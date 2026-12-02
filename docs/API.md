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

本节为联调提案，供前后端确认。现有前端仍读取 `chapter.topics`。确认后，知识导航的类型、演示数据和页面一起改用 `chapter.sections[].topics`，并在选中小节时请求正文。

### 教材目录

`GET /api/v1/knowledge/chapters` 返回 `200` 和按教材顺序排列的目录数组。章包含 `sections`，节包含 `topics`。后端从 `backend/app/data/knowledge/chapters.json` 读取目录。

```json
[
  {
    "id": "derivatives",
    "number": "2",
    "title": "一元函数微分学及其应用",
    "sections": [
      {
        "id": "mean-value-theorems",
        "number": "4",
        "title": "微分中值定理及其应用",
        "topics": [
          {
            "id": "differential-mean-value-theorems",
            "number": "4.2",
            "title": "微分中值定理"
          },
          {
            "id": "rolle-theorem",
            "title": "罗尔定理",
            "kind": "定理"
          },
          {
            "id": "lagrange-mean-value-theorem",
            "title": "拉格朗日中值定理",
            "kind": "定理"
          }
        ]
      }
    ]
  }
]
```

- 章、节、条目均有稳定的字符串 `id` 和 `title`。节 ID 和条目 ID 各自在整套目录内唯一。`number` 用字符串保存教材展示编号，无编号时可省略。
- 条目的 `kind` 和 `summary` 可省略。提供 `kind` 时取 `概念`、`定理` 或 `例题`。暂无子项时，`sections` 或 `topics` 返回 `[]`。
- 错题本的 `topicId` 引用 `topics[].id`。迁移目录时保留已经被引用的 ID，例如 `continuity` 和 `chain-rule`。
- 每个可关联错题的定理在所属小节中有一个独立的条目，`kind` 为 `定理`。同一节的多个定理各用自己的 ID。

### 小节定理

`GET /api/v1/knowledge/sections/{sectionId}` 使用目录中的节 ID 查询小节。响应的 `theorems` 数组按目录顺序返回本节的定理。后端可从 `backend/app/data/knowledge/theorems/{topicId}.md` 读取每条定理的正文。

`GET /api/v1/knowledge/sections/mean-value-theorems` 的 `200` 响应示例

```json
{
  "id": "mean-value-theorems",
  "title": "微分中值定理及其应用",
  "theorems": [
    {
      "topicId": "rolle-theorem",
      "title": "罗尔定理",
      "contentMarkdown": null
    },
    {
      "topicId": "lagrange-mean-value-theorem",
      "title": "拉格朗日中值定理",
      "contentMarkdown": "设 $a<b$。若 $f$ 在 $[a,b]$ 上连续，在 $(a,b)$ 内可导，则存在 $\\xi\\in(a,b)$，使得\n\n$$\nf'(\\xi)=\\frac{f(b)-f(a)}{b-a}.\n$$"
    }
  ]
}
```

- 小节和定理的标题取自目录。`theorems[].topicId` 等于本节对应定理条目的 `id`。
- `contentMarkdown` 是 Markdown 源文本，前端渲染 `$...$` 行内公式和 `$$...$$` 独立公式。单条定理的正文待补充时，该定理仍在列表中，正文为 `null`，仍可查看关联错题。
- 小节存在但没有定理时返回 `200` 和空的 `theorems` 数组。
- 节 ID 不存在时返回 `404` 和 `{"detail":"小节不存在"}`。

### 查看定理的错题

展开某条定理下的「相关错题」时，前端用该定理的 `topicId` 调用现有的错题列表接口。例如 `GET /api/v1/mistakes?topicId=lagrange-mean-value-theorem` 返回该定理关联的错题数组。多条错题可以共享同一个 `topicId`，暂无关联错题时返回 `200` 和 `[]`。

从定理处录入错题时，前端把同一个 `topicId` 填入 `POST /api/v1/mistakes` 的请求体。每条错题关联一个知识点，错题字段和增改删接口沿用下文约定。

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
