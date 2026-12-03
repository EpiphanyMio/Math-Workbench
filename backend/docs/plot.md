# 函数绘图 API

从仓库根目录运行以下命令。

```powershell
cd backend
uv run uvicorn app.main:app --reload
```

Plotly 通过 Kaleido 导出 PNG，需要 Chrome 或 Chromium。系统没有可用浏览器时，在 `backend/` 运行 `uv run plotly_get_chrome`。浏览器位于自定义路径时，启动服务前将 `BROWSER_PATH` 设置为浏览器可执行文件的路径。

两个端点均接收 `Content-Type: application/json`。在 [Swagger UI](http://127.0.0.1:8000/docs) 展开端点，点击 **Try it out**，粘贴请求示例后点击 **Execute**。

## 函数采样

`POST /api/v1/plot/sample` 在指定的横轴区间内等距采样，返回可绘制的坐标点。

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `expression` | LaTeX 字符串 | 必填，1–512 个字符，以 `x` 为变量 |
| `xMin` | 数值 | 必填，有限数值，且小于 `xMax` |
| `xMax` | 数值 | 必填，有限数值 |
| `sampleCount` | 整数 | 必填，2–2000，采样包含区间两端 |

传入公式主体，例如 `\frac{1}{x}` 或 `\sin\left(\pi x\right)`。接口支持常用 LaTeX 子集，包括分数 `\frac{a}{b}`（也支持 `\dfrac`、`\tfrac`）、平方根 `\sqrt{x}`、次方 `x^{2}`、括号、常数 `\pi` 和 `e`、科学计数法、四则运算及隐式乘法（如 `2x`）。可用 `\cdot`、`\times` 和 `\div` 表示乘除。

支持单参数函数 `\sin`、`\cos`、`\tan`、`\arcsin`、`\arccos`、`\arctan`、`\abs`、`\exp`、`\log` 和 `\ln`。三角函数使用弧度，`\log` 和 `\ln` 表示自然对数。参数是 `x` 时可写成 `sinx`、`sin x` 或 `\sin(x)`。复合参数用括号，例如 `sin(2x)` 或 `sin(x+1)`。`sinx^2` 等同于 `sin(x^2)`，正弦值的平方写作 `(sinx)^2`。`log10(x)`、`1/x` 等写法也可用。

直接编辑 JSON 时须将 LaTeX 反斜杠写成两个。JavaScript 中可用 `String.raw` 保存原始公式，再交给 `JSON.stringify` 转义。

**请求示例**

```json
{
  "expression": "\\frac{1}{x}",
  "xMin": -2,
  "xMax": 2,
  "sampleCount": 5
}
```

**成功响应（HTTP 200）**

```json
{
  "expression": "\\frac{1}{x}",
  "segments": [
    [{"x": -2, "y": -0.5}, {"x": -1, "y": -1}],
    [{"x": 1, "y": 1}, {"x": 2, "y": 0.5}]
  ]
}
```

各段内的点按 `x` 递增排列。后端舍弃无定义或非有限的值，并探测相邻采样点之间的缺口和极点。有限次探测可能漏掉很窄的缺口，也可能将快速变化的连续曲线误判为断点。区间内没有可绘制的采样点时，返回 `"segments": []`。

## 渲染 PNG

`POST /api/v1/plot/render` 接收必填的 `segments`，可以直接使用采样响应中的该字段，也可以传入自己的坐标。

- 每段是由 `{"x": 数值, "y": 数值}` 组成的非空数组，全部段合计最多 2000 个点。坐标须为有限数值，绝对值不得超过 `1e100`。
- Plotly 按输入顺序连接同一段的点。段之间留空，单点段显示为圆点。传入 `"segments": []` 会生成空坐标图。PNG 使用透明背景、白色曲线和圆点，以及适合深色页面的浅色坐标轴和刻度。

**请求示例**

```json
{
  "segments": [
    [{"x": -2, "y": -0.5}, {"x": -1, "y": -1}],
    [{"x": 1, "y": 1}, {"x": 2, "y": 0.5}]
  ]
}
```

**成功响应（HTTP 200）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `mimeType` | 字符串 | 固定为 `image/png` |
| `base64` | 字符串 | 960 × 540 PNG 的完整 Base64 编码，可拼接到 `data:image/png;base64,` 后 |

## 输入错误

两个端点都在请求参数无效时返回 HTTP `422`，`detail` 是可显示的错误字符串。例如采样下界大于或等于上界时：

```json
{"detail": "横轴下界须小于上界。"}
```

## 前端串接

通过 Vite 开发代理依次调用采样和渲染接口，并把得到的 Data URL 用作 React 图片的 `src`。

```ts
const headers = { 'Content-Type': 'application/json' }
const sampleResponse = await fetch('/api/v1/plot/sample', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    expression: String.raw`\frac{1}{x}`,
    xMin: -2,
    xMax: 2,
    sampleCount: 5,
  }),
})
const sampleResult = await sampleResponse.json()
if (!sampleResponse.ok) throw new Error(sampleResult.detail ?? '采样失败')

const response = await fetch('/api/v1/plot/render', {
  method: 'POST',
  headers,
  body: JSON.stringify({ segments: sampleResult.segments }),
})
const result = await response.json()
if (!response.ok) throw new Error(result.detail ?? '绘图失败')
const imageUrl = `data:${result.mimeType};base64,${result.base64}`
// <img src={imageUrl} alt="函数图像" />
```
