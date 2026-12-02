# Math-Workbench

数学实践大作业，一个把函数绘图、知识导航和错题复习放在同一界面的数学分析学习工作台。

## 计划功能

- **函数绘图**：输入函数表达式，绘制并查看函数图像。
- **知识导航**：按章节浏览数学分析的概念、定理和典型例题。
- **错题本**：记录题目、错因和正确解法，按知识点归类复习。

## 技术路线

采用前后端分离。前端使用 React，后端使用 Python + FastAPI，用 uv 管理 Python 环境与依赖。

## 协作开发

- 从最新的 `main` 创建功能分支，例如 `feat/plot-api`。完成后发起 Pull Request（PR），至少请一位队友审查通过后再合入 `main`。
- `main` 和多人共用的分支禁止强制推送，也不要用 rebase 改写队友正在使用的提交历史。功能分支需要同步主分支时，先运行 `git fetch origin`，再在功能分支上运行 `git merge origin/main`。

## 前端框架

进入 `frontend/` 后运行 `npm ci` 和 `npm run dev`，打开终端显示的本地地址。默认使用演示数据，可直接访问函数绘图、知识导航和错题本。运行 `npm run build` 检查类型并生成构建产物。

## 后端框架

进入 `backend/` 后运行 `uv sync` 安装依赖，再运行 `uv run uvicorn app.main:app --reload`，打开 `/docs` 查看接口。运行 `uv run python -m unittest discover -s tests` 执行测试。

- [开发交接](docs/HANDOFF.md)
- [前后端接口约定](docs/API.md)
