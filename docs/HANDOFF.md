# Math Workbench 开发交接

React 工作台的页面表现、功能状态和 HTTP 调用有独立的文件。前端负责人可以用演示数据完成整体布局和模块视效，三位功能负责人可以各自开发和联调。

## 本地启动

用 Node.js 运行以下命令。在仓库根目录开始。

```bash
cd frontend
npm ci
npm run dev
```

打开终端显示的本地地址。默认使用演示数据。运行 `npm run check` 检查 TypeScript，运行 `npm run build` 生成 `frontend/dist/`，运行 `npm run preview` 本地查看构建产物。

后端用 uv 管理环境和依赖。在仓库根目录开始。

```bash
cd backend
uv sync                      # 默认连 dev 组一起装，跑测试需要
uv run uvicorn app.main:app --reload
uv run python -m unittest discover -s tests
```

接口前缀为 `/api/v1`，启动后打开 `/docs` 查看。教材目录和定理正文放在 `backend/app/data/knowledge/`，`chapters.json` 是目录，`topics/` 和 `theorems/` 按条目 `id` 命名。

## 代码入口和分工

| 范围 | 页面表现由前端负责人改 | 功能负责人改 |
| --- | --- | --- |
| 整体工作台 | [AppView.tsx](../frontend/src/AppView.tsx)、[App.module.css](../frontend/src/App.module.css)、[基础样式](../frontend/src/styles.css)、[共用界面样式](../frontend/src/ui.module.css) | [App.tsx](../frontend/src/App.tsx) 管理已有路由和 API 注入，新增入口时组内协调 |
| 函数绘图 `#plot` | [Plot View](../frontend/src/features/plot/View.tsx) 和同目录 `view.module.css` | [绘图控制层](../frontend/src/features/plot/index.tsx) 及同目录的 `api.ts`、`mock.ts`。负责表达式、采样、分段和失败处理 |
| 知识导航 `#knowledge` | [Knowledge View](../frontend/src/features/knowledge/View.tsx)，模块专用样式可在同目录加 CSS Module | [知识导航控制层](../frontend/src/features/knowledge/index.tsx) 及同目录的 `api.ts`、`mock.ts`。负责章节数据与稳定的知识点 ID |
| 错题本 `#mistakes` | [Mistakes View](../frontend/src/features/mistakes/View.tsx) 和同目录 `view.module.css` | [错题本控制层](../frontend/src/features/mistakes/index.tsx) 及同目录的 `api.ts`、`mock.ts`。负责筛选、增改删和持久化 |

各模块的 `view-props.ts` 定义画面需要的数据和操作。视图负责 JSX、组件布局和把用户操作交给回调。控制层负责输入状态、请求、业务规则以及加载、成功、失败的状态变化。新增需要联动的控件时，先由两位负责人定好 props 字段，再各自实现。组件样式放在 CSS Modules 中，主题颜色和基础排版通过 `styles.css` 统一调整。

| 模块 | 当前视图接口 |
| --- | --- |
| 绘图 | [view-props.ts](../frontend/src/features/plot/view-props.ts) 提供 `fields`、`onFieldChange`、`onSample`、`result`、`error` 和 `loading`。图表可直接消费 `result.segments`。 |
| 知识导航 | [view-props.ts](../frontend/src/features/knowledge/view-props.ts) 提供三级目录和小节选择。控制层加载小节定理，并按 `topicId` 查询关联错题。演示模式直接使用仓库中的教材目录和定理正文。 |
| 错题本 | [view-props.ts](../frontend/src/features/mistakes/view-props.ts) 提供列表、录题草稿、知识点建议、筛选、复习与删除回调。页面控件绑定方法见[错题本联调说明](MISTAKES.md)。 |

FastAPI 可分别使用 `backend/app/routers/plot.py`、`knowledge.py`、`mistakes.py`，再由 `backend/app/main.py` 注册。共用字段或 HTTP 约定发生变化时，在同一 PR 内更新调用方和接口文档。知识导航与错题本共用知识点 ID。

## 联调

复制一份本地环境配置。

```bash
cd frontend
cp .env.example .env.local
```

把 `VITE_API_MODE` 改为 `http` 并重启 Vite。默认代理将对 `/api/v1` 的请求转给 `http://127.0.0.1:8000`。后端使用其他端口时，调整 `VITE_API_PROXY_TARGET`。正式环境如果由静态服务与 FastAPI 分开承载，可按部署方式配置 `VITE_API_BASE_URL` 及 CORS。

共享 API 入口 `frontend/src/api/index.ts` 负责按模式注入三个客户端。各模块在本目录的 `api.ts` 定义 HTTP 类型和调用，在 `mock.ts` 维护对应的演示数据。演示错题的变更存在内存中，刷新会恢复示例数据。

各模块从包含这套页面拆分的同一提交开始，用独立的功能分支开发，按仓库 README 的流程开 PR 并请队友审查。联调时分别验证首次加载、空数据、失败提示和成功响应。
