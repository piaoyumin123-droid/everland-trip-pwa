# 原子实施任务清单：爱宝乐园 V1

- [x] **T1.1 [关联 R1.1, R5.1]**：项目脚手架、PWA 清单与样式基座 *(⏱️ 耗时: 122.2s)*
  - **Files**: `Create: package.json, tsconfig.json, vite.config.ts, index.html, public/manifest.webmanifest, public/icon.svg, public/sw.js, src/index.css, src/types.ts`
  - **Action**: 初始化 Vite + React + TypeScript + Tailwind CSS v4 项目与依赖，配置 dev proxy 与温暖奶油手账拍立得风 CSS 基座及 PWA 清单。
  - **Verify**: `npm install && npx tsc --noEmit`

- [x] **T1.2 [关联 R1.1, R2.1-R2.4, R3.1-R3.4, R4.1]**：Hono 后端、Node 24 SQLite 数据层与外部天气/地图代理 API *(⏱️ 耗时: 57.7s)*
  - **Files**: `Create: server/db.ts, server/services.ts, server/index.ts`
  - **Action**: 实现 `node:sqlite` 建表与种子数据、Open-Meteo/BigDataCloud 天气城市反查、跨境双引擎地点搜索、REST API 与静态资源托管。
  - **Verify**: 启动后端并运行 curl 冒烟测试验证 `/api/bootstrap` 返回 HTTP 200 且含 `2026-08-26` 与两位成员数据。

- [x] **T1.3 [关联 R1.1, R2.1-R2.4]**：前端 API 封装、身份切换与首页「我们」同屏看板 *(⏱️ 耗时: 57.4s)*
  - **Files**: `Create: src/lib/api.ts, src/lib/format.ts, src/components/IdentityGate.tsx, src/components/HomeTab.tsx`
  - **Action**: 实现类型安全的 API 客户端、纪念日与时区/天气/Apple Maps 链接格式化工具、身份选择页与首页双人看板（含编辑日期、GPS/城市更新、状态胶囊、戳一戳）。
  - **Verify**: `npx tsc --noEmit`

- [x] **T1.4 [关联 R3.1-R3.4, R4.1]**：干饭「食记」拍立得打卡墙 + 共享清单「一起」+ 主框架装配 *(⏱️ 耗时: 22.4s)*
  - **Files**: `Create: src/components/MealsTab.tsx, src/components/ChecklistTab.tsx, src/App.tsx, src/main.tsx`
  - **Action**: 实现拍立得照片流、canvas 图片压缩上传、地点联想与 Apple Maps 直达、双人评论、共享清单分类管理以及顶部/底部安全区主框架。
  - **Verify**: `npm run build`

- [x] **T1.5 [关联 R1.1-R5.2]**：全栈实跑、API 冒烟与 Playwright 移动端视觉及零报错验收 *(⏱️ 耗时: 66.2s)*
  - **Files**: `Modify: specs/aibao-park-v1/verify.md`
  - **Action**: 启动生产服务，执行 curl API 冒烟测试、Playwright 390x844 移动端全流程交互与 Console 0 Error 验收，记录验证报告并保持局域网服务在线。
  - **Verify**: `sdd_init.py status` 输出 100.0%，Playwright Console 0 Error，HTTP 200。
