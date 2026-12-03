# 错题本联调说明

## 在一台电脑上启动

1. 在 `backend/` 运行 `uv sync --frozen` 和 `uv run uvicorn app.main:app --host 127.0.0.1 --port 8000`。启动后可在 `http://127.0.0.1:8000/docs` 展开 mistakes 并试调。
2. 在 `frontend/` 运行 `npm ci`。将 `.env.example` 复制为 `.env.local`，设置 `VITE_API_MODE=http`，保留 `VITE_API_BASE_URL=/api/v1` 和默认代理目标。运行 `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`。
3. 访问 `http://127.0.0.1:5173/#mistakes`；直接访问 `http://127.0.0.1:5173/api/v1/mistakes/topics` 可确认同源代理和教材目录都已接通。

真实数据默认保存在 `backend/local/mistakes.sqlite3`，可用 `MISTAKES_DB_PATH` 指定其他文件。错题及其知识点关联在同一个 SQLite 事务中写入。mock 模式仅用于演示，刷新恢复样例。HTTP 模式读知识导航同一份教材目录；团队维护条目编号和名称，常用别名维护在 `shared/mistake-topics.json`。数学公式与字体在安装依赖后随前端本地提供。

## 标签、知识库和重复保存

错因标签支持自定义，例如“条件遗漏”和“计算失误”。编辑时可输入多个标签，用逗号分隔。点击题卡上的错因标签可筛选同类错题；教材标签会打开对应知识点的详情页，支持刷新及浏览器后退。没有教材正文的条目显示所在章、节及待补充提示。两个筛选框可与“只看待复习”同时使用。

SQLite 自动为已有错题库补建标签表和创建请求记录表。既有错题最初没有自定义标签，仍保留原有的知识点关联。每次开启新增表单生成独立的请求编号，网络中断后重试使用同一编号。后端在同一事务中记录编号及错题，重复请求读取第一次创建的记录。

## 前端页面操作

`MistakesView` 已接入录题、标签、知识点、公式预览、复习和删除控件。页面通过 `view-props.ts` 与控制层交换数据。

| 页面元素 | 读取的数据和调用方式 |
| --- | --- |
| 新增、编辑 | 新增调用 `onStartEdit()`，编辑调用 `onStartEdit(id)`。当 `editor` 有值时，展示 `editor.draft`。文本输入调用 `onDraftChange({ question: value })` 等。 |
| 题目、错因、答案和录入预览 | 从 props 取 `MathText`，例如 `<MathText text={editor.draft.solution} />`。支持普通文字、`$行内公式$` 和 `$$独立公式$$`。题目和答案必填。 |
| 知识点推荐与多选 | 输入改变时 `suggestions` 自动刷新。“全部接受”调用 `onAcceptSuggestions()`，会保留手选项。单选、手动增删均向 `onSetTopics(ids)` 传最终编号数组，完整选项来自 `topics`。允许不选。 |
| 保存、取消及重试 | 绑定 `onSave()`、`onCancelEdit()`。写入期间用 `busy` 禁用重复提交和编辑。失败时展示 `error`，保留录入内容，再点保存即可重试。首次读取失败使用 `onRetryLoad()`。 |
| 列表筛选 | 绑定 `topicFilter/onTopicFilter`（空串为全部）、`pendingOnly/onPendingOnly`。`mistakes` 已按两项条件筛选。 |
| 独立显示答案 | 每条题目单独显示。仅在 `answerIds.includes(id)` 时显示该题错因与答案，按钮调用 `onToggleAnswer(id)`。复习标记独立，调用 `onSetReviewed(id, true或false)`。 |
| 直接删除 | “直接删除”调用 `onDelete(id)`。失败会保留原题。 |
| 做一遍再删除 | `onStartRedo(id)` 打开重做。题目取自 `redoMistake`，草稿绑定 `redo.scratch/onScratchChange`。独立按 `redo.revealed` 控制解法显示，用 `onRevealRedo()` 揭晓。揭晓后可 `onFinishRedoDelete()`；保留及关闭均用 `onKeep()`，保留题目并丢弃本次草稿。 |

## 联调验收

以“用罗尔定理证明拉格朗日中值定理”为例，在题目中写明闭区间连续、开区间可导，在解法中说明减去端点连线后对辅助函数应用罗尔定理。确认推荐两个定理，手动取消再补选；保存后分别按两个知识点找题，再切换复习状态和答案显示。刷新页面并重启后端核对数据。另试保存空答案、断开后端再保存、重做后保留、重做后删除以及直接删除。数学示例在用于展示前由组员核验。

接口参数见 [API.md](API.md#错题本)。在 `backend/` 运行 `uv run python -m unittest discover -s tests`，在 `frontend/` 运行 `npm run check` 和 `npm run build`。
