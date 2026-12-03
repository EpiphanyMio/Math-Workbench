# Math Workbench 前后端接口约定

本文定义三个模块接入 FastAPI 时的请求与响应。前端类型及请求映射分布在 [函数绘图](../frontend/src/features/plot/api.ts)、[知识导航](../frontend/src/features/knowledge/api.ts) 和 [错题本](../frontend/src/features/mistakes/api.ts) 各自的 `api.ts`。模块由 [共享入口](../frontend/src/api/index.ts) 统一注入。

- HTTP 路径以 `/api/v1` 开头。请求与响应使用 JSON，删除成功返回空响应。
- 公共命名用 camelCase。ID 使用稳定的字符串，勿用显示标题作为 ID。
- 列表接口直接返回数组，空列表返回 `[]`。业务错误返回合适的 HTTP 状态码和 `{"detail":"错误说明"}`。FastAPI 默认的结构化 `422` 错误会由现有界面显示为 HTTP 错误提示。

## 函数绘图

`POST /api/v1/plot/sample` 接收以 `x` 为变量的 LaTeX 表达式、横轴范围和采样数。支持的语法见 [函数绘图 API](../backend/docs/plot.md)。

请求示例

```json
{
  "expression": "\\sin(x)",
  "xMin": -6,
  "xMax": 6,
  "sampleCount": 201
}
```

`xMin` 和 `xMax` 为有限数值且下界小于上界，`sampleCount` 为 2–2000 的整数。表达式或区间无效时返回 `422` 和可显示的错误信息。表达式解析应采用支持的运算和函数白名单。

成功返回 `200`，以下响应只节选采样点以展示结构。

```json
{
  "expression": "\\sin(x)",
  "segments": [[{"x": 0, "y": 0}, {"x": 1, "y": 0.8414709848}]]
}
```

每段按 `x` 从小到大排列。断点、定义域缺口和非有限值由后端切成分离的段，前端逐段绘制。区间内没有可绘制的点时返回空 `segments`。

## 知识导航

知识导航页面通过 `chapter.sections[].topics` 显示三级目录，并在选中小节时请求该节的定理正文。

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
        "id": "ch2-sec4",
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

### 小节内容

`GET /api/v1/knowledge/sections/{sectionId}` 使用目录中的节 ID 查询小节。响应的 `theorems` 和 `notes` 分别按目录顺序返回定理和笔记。定理正文来自 `backend/app/data/knowledge/theorems/{topicId}.md`，笔记来自同级的 `topics/{topicId}.md` 或目录摘要。

`GET /api/v1/knowledge/sections/ch2-sec4` 的 `200` 响应示例

```json
{
  "id": "ch2-sec4",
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
  ],
  "notes": [
    {
      "topicId": "ch2-topic-4-3",
      "title": "L'Hospital 法则",
      "contentMarkdown": "使用前先检查未定式类型和法则的适用条件。"
    }
  ]
}
```

- 小节和定理的标题取自目录。`theorems[].topicId` 等于本节对应定理条目的 `id`。
- `contentMarkdown` 是 Markdown 源文本，前端渲染 `$...$` 行内公式和 `$$...$$` 独立公式。单条定理的正文待补充时，该定理仍在列表中，正文为 `null`，仍可查看关联错题。
- 小节存在但没有定理时返回 `200` 和空的 `theorems` 数组。
- `notes` 只包含有正文或摘要的普通条目，每条都带有目录中的 `topicId`、标题和 Markdown 内容。没有笔记时返回 `[]`。
- 节 ID 不存在时返回 `404` 和 `{"detail":"小节不存在"}`。

### 查看定理的错题

展开某条定理下的「相关错题」时，前端用该定理的 `topicId` 调用现有的错题列表接口。例如 `GET /api/v1/mistakes?topicId=lagrange-mean-value-theorem` 返回该定理关联的错题数组。多条错题可以共享同一个 `topicId`，暂无关联错题时返回 `200` 和 `[]`。

单知识点调用方可继续发送 `topicId`。错题本支持保存多个知识点，知识导航页面的交互由对应模块维护。

## 错题本

错题支持自定义分类字段 `tags: string[]`。写入时去除首尾空格并去重；PATCH 省略该字段时保留原标签，传空数组时清空。`GET /api/v1/mistakes?tag=条件遗漏&topicId=continuity` 返回同时满足两项条件的题。

POST 可携带 UUID 格式的 `Idempotency-Key` 请求头。首次创建返回 201，同一编号重试返回 200 及已经保存的记录，重试时的请求体不会覆盖已有记录。修改内容用 PATCH。原题已删除后，同一编号返回 410。

教材标签链接到 `#knowledge?topic=<知识点编号>`。`GET /api/v1/knowledge/topics/{topicId}` 返回 `id`、`title`、`chapter`、`section` 和可为 null 的 `contentMarkdown`，不存在的编号返回 404。

| 方法与路径 | 请求 | 成功响应 |
| --- | --- | --- |
| `GET /api/v1/mistakes` | 可选查询参数 `topicId` | `200`，错题数组 |
| `GET /api/v1/mistakes/topics` | 无 | `200`，从教材目录提取的 `{id,title,keywords}` 数组 |
| `POST /api/v1/mistakes` | 必填 `question` 和 `solution`，选填 `title`、`reason`、`status`、`topicIds` | `201`，服务端生成 ID 后的错题对象 |
| `PATCH /api/v1/mistakes/{id}` | 除 `id` 外需要更新的字段 | `200`，更新后的完整对象 |
| `DELETE /api/v1/mistakes/{id}` | 路径中的错题 ID | `204`，空响应 |

```json
{
  "id": "mistake-1",
  "title": "分段函数在连接点是否连续？",
  "topicIds": ["continuity"],
  "topicId": "continuity",
  "question": "判断分段函数在连接点的连续性。",
  "reason": "只计算了单侧极限。",
  "solution": "比较左右极限与连接点的函数值。",
  "status": "pending"
}
```

题目和答案去掉首尾空白后必须有内容。省略标题时取题目首行（最多 60 字），错因默认空字符串，状态默认 `pending`。修改时仅传变化字段。通过 `{"status":"reviewed"}` 标记已复习，传 `pending` 可改回。

知识点编号取自教材目录。传 `topicIds` 替换整组关联，传空数组清空，省略则保留。单数 `topicId` 写入等价于传单元素数组，同一请求只能选一种写法。返回的 `topicId` 是首个关联或 `null`。按一个编号筛选时返回所有包含该编号的题，响应仍保留每题完整的关联数组。无效编号或缺少必填内容返回 `422`，目标错题不存在返回 `404`。

推荐在本机 React 控制层计算，保存时仅提交录题人确认的编号。界面回调、公式预览和启动方法见[错题本联调说明](MISTAKES.md)。
