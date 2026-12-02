import ast
import base64
import math
import operator
import re
from collections.abc import Callable
from io import BytesIO
from threading import Lock
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from pydantic import BaseModel, Field, FiniteFloat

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


# Bound coordinates before Matplotlib computes axis spans and tick locations.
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
    if isinstance(node, ast.Constant) and type(node.value) in (int, float):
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
    if not re.fullmatch(r"[A-Za-z0-9_+*/^.() \t-]+", expression):
        raise ValueError("表达式含有不支持的字符。")
    try:
        tree = ast.parse(expression.replace("^", "**"), mode="eval")
    except SyntaxError as exc:
        raise ValueError("表达式语法无效。请使用显式乘号，例如 2*x。") from exc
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

    # Matplotlib uses shared internal state even with independent figures.
    with render_lock, BytesIO() as png:
        figure = Figure(figsize=(8, 4.5), dpi=120, layout="constrained")
        canvas = FigureCanvasAgg(figure)
        axes = figure.subplots()
        axes.set(xlabel="x", ylabel="y")
        axes.grid(alpha=0.25)
        for segment in payload.segments:
            axes.plot(
                [point.x for point in segment],
                [point.y for point in segment],
                color="#1a7962",
                marker="o" if len(segment) == 1 else None,
            )
        canvas.print_png(png)
        return RenderResult(base64=base64.b64encode(png.getvalue()).decode("ascii"))
