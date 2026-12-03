import re


FUNCTION_NAMES = {
    "sin", "cos", "tan", "asin", "acos", "atan",
    "sqrt", "abs", "exp", "log", "ln", "log10",
}
COMMANDS = {"\\pi": "pi", "\\cdot": "*", "\\times": "*", "\\div": "/"}
FUNCTION_ALIASES = {"arcsin": "asin", "arccos": "acos", "arctan": "atan"}
FUNCTION_PATTERN = "|".join(sorted(FUNCTION_NAMES | FUNCTION_ALIASES.keys(), key=lambda name: (-len(name), name)))
TOKEN = re.compile(
    rf"(?:\\)?(?:{FUNCTION_PATTERN})(?=[ \t]*x(?![A-Za-z0-9_]))"
    r"|\\[A-Za-z]+|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?"
    rf"|(?:{FUNCTION_PATTERN}|pi|x|e)(?![A-Za-z_])"
    r"|\*\*|[{}()+*/^-]|[ \t]+"
)


def normalize_latex(expression: str) -> str:
    tokens = []
    position = 0
    while position < len(expression):
        match = TOKEN.match(expression, position)
        if not match:
            raise ValueError("表达式含有不支持的字符、函数或变量。")
        token = match[0]
        position = match.end()
        if not token.isspace():
            tokens.append(token)

    # Sizing commands only modify the appearance of parentheses.
    sized = []
    for index, token in enumerate(tokens):
        if token in ("\\left", "\\right"):
            delimiter = "(" if token == "\\left" else ")"
            if tokens[index + 1:index + 2] != [delimiter]:
                raise ValueError("请将 \\left 和 \\right 与圆括号搭配使用。")
        else:
            sized.append(token)
    return LatexTokens(sized).sequence()


class LatexTokens:
    def __init__(self, tokens: list[str]):
        self.tokens = tokens
        self.index = 0

    def peek(self) -> str:
        return self.tokens[self.index] if self.index < len(self.tokens) else ""

    def take(self) -> str:
        token = self.peek()
        self.index += 1
        return token

    def group(self, opening: str) -> str:
        if self.peek() != opening:
            raise ValueError("LaTeX 分数和根号的参数须使用花括号。")
        self.take()
        return "(" + self.sequence("}" if opening == "{" else ")") + ")"

    def atom(self) -> str:
        token = self.peek()
        if token in ("(", "{"):
            return self.group(token)
        self.take()
        if token in ("\\frac", "\\dfrac", "\\tfrac"):
            numerator = self.group("{")
            denominator = self.group("{")
            return f"({numerator}/{denominator})"
        if token == "\\sqrt" and self.peek() != "x":
            return "sqrt" + self.group("{")
        name = token.removeprefix("\\")
        name = FUNCTION_ALIASES.get(name, name)
        if name in FUNCTION_NAMES:
            if self.peek() in ("(", "{"):
                return name + self.group(self.peek())
            if not self.is_atom(self.peek()):
                raise ValueError("函数缺少参数，例如 sinx 或 sin(x+1)。")
            if self.peek() != "x" and not token.startswith("\\"):
                raise ValueError("复合参数请使用括号，例如 sin(2x)。")
            argument = self.atom()
            if self.peek() in ("^", "**"):
                self.take()
                if not self.is_atom(self.peek()):
                    raise ValueError("次方缺少指数。")
                argument += "**" + self.atom()
            return f"{name}({argument})"
        return COMMANDS.get(token, token)

    @staticmethod
    def is_atom(token: str) -> bool:
        return bool(token) and COMMANDS.get(token, token) not in {
            "+", "-", "*", "/", "^", "**", ")", "}",
        }

    def sequence(self, closing: str = "") -> str:
        parts = []
        previous_atom = False
        while self.peek() and self.peek() != closing:
            token = self.peek()
            mapped = COMMANDS.get(token, token)
            if mapped in ("+", "-", "*", "/", "^", "**"):
                self.take()
                parts.append("**" if mapped == "^" else mapped)
                previous_atom = False
                continue
            if token in (")", "}"):
                raise ValueError("表达式括号不匹配。")
            if previous_atom:
                if token[0].isdigit() or token.startswith("."):
                    raise ValueError("数字前缺少运算符。")
                parts.append("*")
            parts.append(self.atom())
            previous_atom = True
        if closing and self.take() != closing:
            raise ValueError("表达式括号不匹配。")
        if closing and not parts:
            raise ValueError("括号内缺少表达式。")
        return " ".join(parts)
