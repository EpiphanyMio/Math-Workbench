# Math Workbench 开发交接

React 工作台包含总览和三个独立模块页。现阶段已有导航、模块入口、共享 API 客户端和演示数据。基础样式集中在一处，三位模块开发者可以各自接入功能，前端负责人统一处理界面和视效。

## 本地启动

用 Node.js 运行以下命令。在仓库根目录开始。

```bash
cd frontend
npm ci
npm run dev
```

打开终端显示的本地地址。默认使用演示数据。运行 `npm run check` 检查 TypeScript，运行 `npm run build` 生成 `frontend/dist/`，运行 `npm run preview` 本地查看构建产物。

## 代码入口和分工

| 负责人 | 前端入口 | 后端建议入口 | 当前页面与后续对接 |
| --- | --- | --- | --- |
| 前端与 React 视效 | `frontend/src/App.tsx`、`frontend/src/styles.css` | — | 维护布局、导航和共享交互。在绘图页的采样结果区域接入图表视效。 |
| 函数绘图 | `frontend/src/features/plot/index.tsx`，路由 `#plot` | `backend/app/routers/plot.py` | 页面已能发送采样请求并显示采样数量。实现表达式解析、采样与断点分段。渲染层从 `PlotResult.segments` 读取坐标。 |
| 知识导航 | `frontend/src/features/knowledge/index.tsx`，路由 `#knowledge` | `backend/app/routers/knowledge.py` | 页面已挂载章节列表和知识点展开。实现章节数据与知识点内容，保持知识点 ID 稳定。 |
| 错题本 | `frontend/src/features/mistakes/index.tsx`，路由 `#mistakes` | `backend/app/routers/mistakes.py` | 页面已挂载列表和详情。客户端已预留筛选与增改删，模块负责人接入表单、筛选和后端持久化。 |

后端文件名是建议的分工边界。后端可在 `backend/app/main.py` 统一注册三个路由，把模块私有实现放在各自文件里。数据类型或共享样式有变更时，在同一个 PR 里同步修改相关调用方和文档。

## 联调

复制一份本地环境配置。

```bash
cd frontend
cp .env.example .env.local
```

把 `VITE_API_MODE` 改为 `http` 并重启 Vite。默认代理将对 `/api/v1` 的请求转给 `http://127.0.0.1:8000`。后端使用其他端口时，调整 `VITE_API_PROXY_TARGET`。正式环境如果由静态服务与 FastAPI 分开承载，可按部署方式配置 `VITE_API_BASE_URL` 及 CORS。

页面通过各自的 `api` 参数调用模块接口。演示客户端在 `frontend/src/api/mock.ts`，HTTP 客户端在 `frontend/src/api/index.ts`，两者共用 `frontend/src/api/contracts.ts`。演示错题的变更存在内存中，刷新会恢复示例数据。

各模块用自己的功能分支提交。按仓库 README 的流程同步 `main`、开 PR 并请队友审查。联调时分别验证首次加载、空数据、失败提示和成功响应。涉及跨模块数据时，使用同一份知识点 ID 测试筛选。
