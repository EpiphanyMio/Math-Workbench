# 知识导航 API

从仓库根目录运行以下命令。

```powershell
cd backend
uv run uvicorn app.main:app --reload
```

在 [Swagger UI](http://127.0.0.1:8000/docs) 展开 `knowledge` 下的端点，点击 **Try it out**，再点击 **Execute**。两个接口均为 GET，成功时返回 HTTP `200` 和 JSON。

## 教材目录

`GET /api/v1/knowledge/chapters` 按教材顺序返回「章 → 节 → 条目」。章的 `sections` 包含各节，节的 `topics` 包含该节的条目。

| 字段 | 说明 |
| --- | --- |
| `id`、`title` | 章、节和条目的稳定标识及显示标题 |
| `number` | 可选的教材编号，类型为字符串，例如 `"4.3"` |
| `kind`、`summary` | 条目的可选分类和摘要。分类可以是 `概念`、`定理` 或 `例题` |

**成功响应（节选）**

```json
[
  {
    "id": "derivatives",
    "title": "一元函数微分学及其应用",
    "number": "2",
    "sections": [
      {
        "id": "ch2-sec4",
        "title": "微分中值定理及其应用",
        "number": "4",
        "topics": [
          {
            "id": "lagrange-mean-value-theorem",
            "title": "拉格朗日中值定理",
            "kind": "定理"
          },
          {
            "id": "ch2-topic-4-3",
            "title": "L'Hospital 法则",
            "number": "4.3"
          }
        ]
      }
    ]
  }
]
```

## 小节内容

`GET /api/v1/knowledge/sections/{sectionId}` 使用目录中节的 `id` 查询，例如 `ch2-sec4`。返回该节的 `id`、`title`、`theorems` 和 `notes`。两个数组各自保持目录中的条目顺序。

**成功响应（节选）**

```json
{
  "id": "ch2-sec4",
  "title": "微分中值定理及其应用",
  "theorems": [
    {
      "topicId": "lagrange-mean-value-theorem",
      "title": "拉格朗日中值定理",
      "contentMarkdown": "**Lagrange 中值定理**：$f\\in C[a,b]$，在 $(a,b)$ 可导 $\\Rightarrow\\exists\\xi\\in(a,b)$，$f(b)-f(a)=f'(\\xi)(b-a)$。\n"
    }
  ],
  "notes": [
    {
      "topicId": "ch2-topic-4-3",
      "title": "L'Hospital 法则",
      "contentMarkdown": "- **$\\frac00$ 型**：$f,g\\to0$，在 $x_0$ 的某去心邻域内 $g'\\ne0$，$\\lim\\frac{f'}{g'}=A$（或 $\\infty$）$\\Rightarrow\\lim\\frac fg=A$；$\\frac\\infty\\infty$ 型有相应结论。"
    }
  ]
}
```

- 每条定理或笔记的 `topicId` 对应目录中条目的 `id`。`contentMarkdown` 使用 Markdown，公式可用 `$...$` 或 `$$...$$`。
- 定理暂无正文时，`contentMarkdown` 为 `null`。普通条目有笔记正文或摘要时才出现在 `notes` 中。
- 没有定理或笔记时，对应数组返回 `[]`。小节 ID 不存在时返回 HTTP `404` 和 `{"detail":"小节不存在"}`。

## 维护教材数据

| 文件 | 内容 |
| --- | --- |
| [chapters.json](../app/data/knowledge/chapters.json) | 章节、标题、编号和条目顺序 |
| `app/data/knowledge/theorems/{topicId}.md` | 定理正文，对应条目的 `kind` 设为 `定理` |
| `app/data/knowledge/topics/{topicId}.md` | 定义、公式或解题笔记。没有 Markdown 时可使用目录中的 `summary` |

新增条目时在目录中分配全局唯一的 `id`，正文文件用同一个 ID 命名。调整标题、编号或顺序时保留已有 ID，错题本用它维护关联。

## 前端串接

前端直达链接使用教材编号。小节链接形如 `#knowledge?section=ch2-sec-4`，定理链接形如 `#knowledge?knowledge=ch2-sec-4-theorem-3`，普通条目用 `-topic-<序号>`。定理和普通条目分别按本节目录顺序从 1 编号。前端将链接编号映射回接口使用的目录 ID。

进入知识导航时加载目录，选中小节后再请求详情。页面优先展示定理，仅有笔记的小节默认展开笔记。展开某条定理的「相关错题」时，用同一个 `topicId` 筛选错题，例如 `GET /api/v1/mistakes?topicId=lagrange-mean-value-theorem`。

本地与后端联调时设置 `VITE_API_MODE=http`。Vite 默认将 `/api/v1` 请求代理到 `http://127.0.0.1:8000`。环境配置见 [开发交接](../../docs/HANDOFF.md#联调)。
