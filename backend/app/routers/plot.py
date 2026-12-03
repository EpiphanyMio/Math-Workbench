import ast
import base64
import math
import operator
from collections.abc import Callable
from threading import Lock
from typing import Annotated, Literal

import plotly.graph_objects as go
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, FiniteFloat

from .latex import normalize_latex

router = APIRouter()
Evaluator = Callable[[float], float]

FUNCTIONS = {
    "sin": math.sin, "cos": math.cos, "tan": math.tan,
    "asin": math.asin, "acos": math.acos, "atan": math.atan,
    "sqrt": math.sqrt, "abs": abs, "exp": math.exp,
    "log": math.log, "ln": math.log, "log10": math.log10,
}
CONSTANTS = {"pi": math.pi, "e": math.e}
BINARY_OPERATORS = {
    ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
    ast.Div: operator.truediv, ast.Pow: math.pow,
}
UNARY_OPERATORS = {ast.UAdd: operator.pos, ast.USub: operator.neg}


class PlotRequest(BaseModel):
    expression: str = Field(min_length=1, max_length=512)
    xMin: FiniteFloat = Field(strict=True)
    xMax: FiniteFloat = Field(strict=True)
    sampleCount: int = Field(strict=True, ge=2, le=2000)


class Point(BaseModel):
    x: float
    y: float


class PlotResult(BaseModel):
    expression: str
    segments: list[list[Point]]


# Bound coordinates before the renderer computes axis spans and tick locations.
RenderCoordinate = Annotated[FiniteFloat, Field(strict=True, ge=-1e100, le=1e100)]


class RenderPoint(Point):
    x: RenderCoordinate
    y: RenderCoordinate


RenderSegment = Annotated[list[RenderPoint], Field(min_length=1, max_length=2000)]


class RenderRequest(BaseModel):
    segments: list[RenderSegment] = Field(max_length=2000)


class RenderResult(BaseModel):
    mimeType: Literal["image/png"] = "image/png"
    base64: str


render_lock = Lock()


def build_evaluator(node: ast.AST) -> Evaluator:
    if (
        isinstance(node, ast.Constant)
        and isinstance(node.value, (int, float))
        and not isinstance(node.value, bool)
    ):
        value = float(node.value)
        if math.isfinite(value):
            return lambda x: value
    if isinstance(node, ast.Name):
        if node.id == "x":
            return lambda x: x
        if node.id in CONSTANTS:
            return lambda x: CONSTANTS[node.id]
    if isinstance(node, ast.BinOp) and type(node.op) in BINARY_OPERATORS:
        operation = BINARY_OPERATORS[type(node.op)]
        left = build_evaluator(node.left)
        right = build_evaluator(node.right)
        return lambda x: operation(left(x), right(x))
    if isinstance(node, ast.UnaryOp) and type(node.op) in UNARY_OPERATORS:
        operation = UNARY_OPERATORS[type(node.op)]
        operand = build_evaluator(node.operand)
        return lambda x: operation(operand(x))
    if (
        isinstance(node, ast.Call)
        and isinstance(node.func, ast.Name)
        and node.func.id in FUNCTIONS
        and len(node.args) == 1
        and not node.keywords
    ):
        function = FUNCTIONS[node.func.id]
        argument = build_evaluator(node.args[0])
        return lambda x: function(argument(x))
    raise ValueError("表达式含有不支持的运算、函数或变量。")


def parse_expression(expression: str) -> Evaluator:
    try:
        tree = ast.parse(normalize_latex(expression), mode="eval")
    except SyntaxError as exc:
        raise ValueError("LaTeX 表达式语法无效。") from exc
    return build_evaluator(tree.body)


def evaluate(function: Evaluator, x: float) -> float | None:
    try:
        value = function(x)
    except (ArithmeticError, ValueError):
        return None
    return value if math.isfinite(value) else None


def crosses_gap(function: Evaluator, left: Point, right: Point) -> bool:
    # Interior probes can catch domain holes and poles between grid points.
    values = [left.y]
    for index in range(1, 8):
        fraction = index / 8
        x = left.x * (1 - fraction) + right.x * fraction
        value = evaluate(function, x)
        if value is None:
            return True
        values.append(value)
    values.append(right.y)
    return min(values) < 0 < max(values) and (
        max(map(abs, values)) > 2 * max(abs(left.y), abs(right.y))
    )


@router.post("/plot/sample", response_model=PlotResult)
def sample_plot(payload: PlotRequest) -> PlotResult:
    if payload.xMin >= payload.xMax:
        raise HTTPException(422, "横轴下界须小于上界。")
    expression = payload.expression.strip()
    try:
        function = parse_expression(expression)
    except (ValueError, OverflowError, RecursionError) as exc:
        raise HTTPException(422, str(exc)) from exc

    segments: list[list[Point]] = []
    segment: list[Point] = []
    for index in range(payload.sampleCount):
        fraction = index / (payload.sampleCount - 1)
        x = payload.xMin * (1 - fraction) + payload.xMax * fraction
        if segment and x <= segment[-1].x:
            continue
        value = evaluate(function, x)
        if segment and (
            value is None or crosses_gap(function, segment[-1], Point(x=x, y=value))
        ):
            segments.append(segment)
            segment = []
        if value is not None:
            segment.append(Point(x=x, y=value))
    if segment:
        segments.append(segment)
    return PlotResult(expression=expression, segments=segments)


@router.post("/plot/render", response_model=RenderResult)
def render_plot(payload: RenderRequest) -> RenderResult:
    if sum(map(len, payload.segments)) > 2000:
        raise HTTPException(422, "所有曲线段合计最多可包含 2000 个点。")

    x: list[float | None] = []
    y: list[float | None] = []
    single_points: list[RenderPoint] = []
    for segment in payload.segments:
        if len(segment) == 1:
            single_points.append(segment[0])
            continue
        x.extend(point.x for point in segment)
        y.extend(point.y for point in segment)
        x.append(None)
        y.append(None)

    figure = go.Figure()
    figure.add_scatter(
        x=x, y=y, mode="lines", connectgaps=False,
        line={"color": "#ffffff", "width": 3},
    )
    if single_points:
        figure.add_scatter(
            x=[point.x for point in single_points],
            y=[point.y for point in single_points],
            mode="markers", marker={"color": "#ffffff", "size": 7},
        )
    figure.update_layout(
        template="plotly_white", showlegend=False,
        paper_bgcolor="rgba(0, 0, 0, 0)", plot_bgcolor="rgba(0, 0, 0, 0)",
        margin={"l": 48, "r": 28, "t": 24, "b": 48},
        font={"color": "#dedede", "size": 13},
        xaxis_title="x", yaxis_title="y",
    )
    axes = {
        "showline": False, "gridcolor": "rgba(210, 210, 210, 0.16)",
        "zeroline": True, "zerolinecolor": "rgba(210, 210, 210, 0.6)", "zerolinewidth": 2,
        "rangemode": "tozero",
    }
    figure.update_xaxes(**axes)
    figure.update_yaxes(**axes)

    # Serialize exports to limit concurrent headless browser launches.
    with render_lock:
        png = figure.to_image(format="png", width=960, height=540, scale=1)
    return RenderResult(base64=base64.b64encode(png).decode("ascii"))
