# Welding Harness — 智能焊接编排与校验平台（Demo）

面向管理层的工业焊接 Harness 平台原型演示：展示感知、配方选择、路径规划、仿真校验、故障诊断、局部恢复、模拟执行与质量追溯的完整任务驱动工作流。

> ⚠️ 本项目为纯前端演示原型。所有数据为本地确定性模拟（Mock），所有"机器人执行"均为模拟，不连接、不下发任何真实设备指令。

## 项目文档索引

| 文档 | 内容 |
|---|---|
| [DEMO_SPEC.md](./DEMO_SPEC.md) | 产品需求规格（原始输入，英文） |
| [docs/01-product-architecture.md](./docs/01-product-architecture.md) | 产品定位、四层系统架构、模块职责与调用关系 |
| [docs/02-business-workflow.md](./docs/02-business-workflow.md) | 九阶段工作流 DAG、任务/焊缝/Attempt 状态机、异常处理与恢复流程 |
| [docs/03-data-model.md](./docs/03-data-model.md) | 核心 TypeScript 数据结构、实体关系、追溯机制 |
| [docs/04-ui-design.md](./docs/04-ui-design.md) | 页面导航结构、各页面功能、核心交互与跳转关系 |
| [docs/05-development-plan.md](./docs/05-development-plan.md) | MVP 开发阶段（P0–P8）、任务、优先级与验收标准 |
| [docs/06-technical-decisions.md](./docs/06-technical-decisions.md) | 技术选型、关键架构决策记录（AD-01~08）、明确不实现的功能 |

## 当前状态

**设计阶段已完成，待确认后启动开发**（见 [开发计划](./docs/05-development-plan.md)）。

## 安装与运行

```bash
npm install    # 安装依赖
npm run dev    # 启动开发服务器（默认 http://localhost:5173）
npm run build  # 类型检查 + 生产构建
```

当前进度：P0（整体 UI 框架）已完成 —— 全局导航 / 顶部状态栏与六个页面的静态骨架（含演示任务快照数据）。P2/P3 将接入 Harness 引擎实现真实交互。
