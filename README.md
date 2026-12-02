# Math-Workbench

数学实践大作业，一个把函数绘图、知识导航和错题复习放在同一界面的数学分析学习工作台。

## 计划功能

- **函数绘图**：输入函数表达式，绘制并查看函数图像。
- **知识导航**：按章节浏览数学分析的概念、定理和典型例题。
- **错题本**：记录题目、错因和正确解法，按知识点归类复习。

## 技术路线

采用前后端分离。前端使用 React，后端使用 Python + FastAPI，用 uv 管理 Python 环境与依赖。

## 协作开发

- **页面与视效**由前端负责人维护，包括整体布局 `AppView.tsx`、各模块的 `View.tsx` 和样式。视图通过 props 读取数据和触发回调。
- **模块功能**由函数绘图、知识导航、错题本的负责人分别维护。各自修改模块的 `index.tsx`（状态和操作）、`api.ts`（接口调用）、`mock.ts`（演示数据）及对应的 FastAPI 路由。
- **接口变更**先对齐。新增控件时，先约定 `view-props.ts` 的数据和回调，再分别实现。修改 HTTP 字段时同步更新调用方和接口文档。
- **分支与评审**按同一基线开展。框架合入前从 `feat/workbench-shell` 各开分支，合入后从最新 `main` 开分支。PR 由至少一位队友审查通过后合入。同步主分支用 `git fetch origin` 和 `git merge origin/main`，共享分支禁止强推或用 rebase 改写历史。

## 前端框架

进入 `frontend/` 后运行 `npm ci` 和 `npm run dev`，打开终端显示的本地地址。默认使用演示数据，可直接访问函数绘图、知识导航和错题本。运行 `npm run build` 检查类型并生成构建产物。

## 后端框架

进入 `backend/` 后运行 `uv sync` 安装依赖，再运行 `uv run uvicorn app.main:app --reload`，打开 `/docs` 查看接口。运行 `uv run python -m unittest discover -s tests` 执行测试。

- [开发交接](docs/HANDOFF.md)
- [前后端接口约定](docs/API.md)

## 后端

进入 `backend/` 后运行 `uv run uvicorn app.main:app --reload` 启动后端测试服务器

- [绘图后端启动与调用](backend/docs/plot.md)
