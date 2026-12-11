# SpaceLab · 太空科普互动实验室 项目规则与上下文

## 项目定位
- **项目名称**：SpaceLab（太空科普互动实验室）
- **仓库地址**：`git@github.com:zhangzhibin/spacelab.git`
- **定位**：面向纯 Web 的太空宇宙主题互动科普小游戏与天体物理可视化实验集合。
- **技术栈**：Vite + React 19 + TypeScript + Three.js（WebGL）+ 2D Canvas，程序化生成纹理（零外部图片依赖，加载快）。

## 目录与现有实验
- `src/core/`：纯 TypeScript 模拟引擎与全局模块
  - `i18n.tsx`：全站中英双语上下文（`中 / EN`），新增实验必须同步支持中英双语。
  - `astro-sim.ts`、`bigbang-sim.ts`、`blackhole-sim.ts`、`station-sim.ts`：各实验的物理与玩法模拟内核。
- `src/components/HubHeader.tsx`、`src/App.tsx`：顶部实验切换与 Hash 路由。
- `src/labs/`：各独立实验目录
  1. `sun-earth-moon/`（`#sun-earth-moon`）— 01 · 日月地三体关系
  2. `big-bang/`（`#big-bang`）— 02 · 从宇宙大爆炸到地球诞生
  3. `black-hole/`（`#black-hole`）— 03 · 黑洞的诞生
  4. `space-station/`（`#space-station`）— 04 · 轨道空间站建设（玩法驱动，知识即规则 `knowledge.ts`）

## 开发与构建规范
- **本地开发（允许局域网访问）**：`npm run dev`（监听 `0.0.0.0:5178`）
- **生产校验**：每次功能修改完成后执行 `npm run build`（`tsc && vite build`）确保零 TypeScript 错误。
- **新增实验约定**：
  - 优先采用“玩法驱动科普”（把真实天体物理或航天工程约束直接做成交互/胜负机制，避免纯静态文字堆砌）。
  - 所有用户可见文本必须接入 `src/core/i18n.tsx` 支持中英双语。
  - 在 `HubHeader.tsx` 和 `App.tsx` 中注册独立 Hash 路由与入口。

## 协作与沟通偏好
- 保持客观、理性、直接的沟通方式，不使用吹捧式开场白或强烈情绪表达。
- 新项目仓库默认存放于 `/Users/zhangzhibin/Documents/mygit/cloudcr/` 目录下。
