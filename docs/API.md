# Math Workbench 前后端接口约定

本文定义三个模块接入 FastAPI 时的请求与响应。前端类型及请求映射分布在 [函数绘图](../frontend/src/features/plot/api.ts)、[知识导航](../frontend/src/features/knowledge/api.ts) 和 [错题本](../frontend/src/features/mistakes/api.ts) 各自的 `api.ts`。模块由 [共享入口](../frontend/src/api/index.ts) 统一注入。

- HTTP 路径以 `/api/v1` 开头。请求与响应使用 JSON，删除成功返回空响应。
- 公共命名用 camelCase。ID 使用稳定的字符串，勿用显示标题作为 ID。
- 列表接口直接返回数组，空列表返回 `[]`。业务错误返回合适的 HTTP 状态码和 `{"detail":"错误说明"}`。FastAPI 默认的结构化 `422` 错误会由现有界面显示为 HTTP 错误提示。

## 函数绘图

`POST /api/v1/plot/sample` 接收表达式、横轴范围及期望的采样数。表达式以 `x` 为变量。支持的函数和运算符由绘图模块实现，并在其输入提示中列出。

请求示例

```json
{
  "expression": "sin(x)",
  "xMin": -6,
  "xMax": 6,
  "sampleCount": 201
}
```

`xMin` 和 `xMax` 为有限数值且下界小于上界，`sampleCount` 为 2–2000 的整数。表达式或区间无效时返回 `422` 和可显示的错误信息。表达式解析应采用支持的运算和函数白名单。

成功返回 `200`，以下响应只节选采样点以展示结构。

```json
{
  "expression": "sin(x)",
  "segments": [[{"x": 0, "y": 0}, {"x": 1, "y": 0.8414709848}]]
}
```

每段按 `x` 从小到大排列。断点、定义域缺口和非有限值由后端切成分离的段，前端逐段绘制。区间内没有可绘制的点时返回空 `segments`。

## 知识导航

`GET /api/v1/knowledge/chapters` 返回按课程顺序排列的章节及其知识点。章节和知识点各有独立 ID，知识点 ID 在所有章节之间唯一，供错题本引用。

```json
[
  {
    "id": "limits",
    "title": "极限与连续",
    "topics": [
      {
        "id": "continuity",
        "title": "函数的连续性",
        "kind": "概念",
        "summary": "比较函数在一点的极限和该点的函数值。"
      }
    ]
  }
]
```

`kind` 取 `概念`、`定理` 或 `例题`。暂无知识点的章节返回空 `topics`。

## 错题本

| 方法与路径 | 请求 | 成功响应 |
| --- | --- | --- |
| `GET /api/v1/mistakes` | 可选查询参数 `topicId` | `200`，错题数组 |
| `POST /api/v1/mistakes` | 除 `id` 外的全部字段 | `201`，服务端生成 ID 后的错题对象 |
| `PATCH /api/v1/mistakes/{id}` | 除 `id` 外需要更新的字段 | `200`，更新后的完整对象 |
| `DELETE /api/v1/mistakes/{id}` | 路径中的错题 ID | `204`，空响应 |

```json
{
  "id": "mistake-1",
  "title": "分段函数在连接点是否连续？",
  "topicId": "continuity",
  "question": "判断分段函数在连接点的连续性。",
  "reason": "只计算了单侧极限。",
  "solution": "比较左右极限与连接点的函数值。",
  "status": "pending"
}
```

`topicId` 引用知识导航中的知识点，`status` 取 `pending`（待复习）或 `reviewed`（已复习）。创建或更新引用无效知识点时返回 `422`，更新或删除不存在的错题时返回 `404`。
