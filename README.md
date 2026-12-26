[![CI](https://github.com/piaoyumin123-droid/everland-trip-pwa/actions/workflows/ci.yml/badge.svg)](https://github.com/piaoyumin123-droid/everland-trip-pwa/actions/workflows/ci.yml)

# Everland Trip PWA · 爱宝乐园跨境双人行程与开销助手

> **English**: A lightweight cross-border theme park trip & shared expense PWA built with React, Vite, and Hono.  
> **中文**：基于 React + Vite + Hono 构建的爱宝乐园跨境双人轻量化行程规划与开销管理 PWA 全栈应用。

---

## ✨ Features / 核心功能

- **Trip Timeline & Checklist / 行程时间轴与行前清单**: Manage park attractions, dining plans, and packing checklists in one mobile-first PWA. / 移动端优先的园区项目时间轴、餐饮安排与行前清单管理。
- **Offline-Ready PWA / 离线可用 PWA**: Includes `manifest.webmanifest` and Service Worker (`sw.js`) with standalone offline demo (`dist-demo/`). / 内置 `manifest.webmanifest` 与 `sw.js`，支持离线缓存与独立演示版。
- **Lightweight Backend / 轻量服务端**: Powered by Hono (`server/index.ts`, `server/db.ts`). / 使用 Hono 搭建轻量接口与数据存储。

## 🛠️ Tech Stack / 技术栈

- **Frontend**: React, Lucide Icons, PWA (`public/manifest.webmanifest`, `public/sw.js`)
- **Backend**: Hono (`@hono/node-server`), TypeScript

## 🚀 Quick Start / 快速启动

```bash
npm install
npm run dev
```


---

## Engineering Trade-offs & 踩坑复盘

### 1. iPhone Safari 高 DPR 下 Canvas 2D 背景掉帧 → 粒子上限与帧率节流
- **现象**：首版星空与烟花动效在 iPhone 3x DPR 屏幕上全屏重绘像素量翻 9 倍，滑动行程卡片时出现明显掉帧和发烫。
- **方案权衡**：将 Canvas 渲染 DPR 上限钳制在 `Math.min(window.devicePixelRatio, 2)`，并在页面不可见（`visibilitychange`）或切至表单输入时暂停 `requestAnimationFrame` 循环，兼顾观感与续航。

### 2. 无后端静态演示与全栈自托管双模式共存
- **现象**：GitHub Pages 仅支持纯静态托管，但完整版需要 Hono + SQLite 持久化双人记账与照片上传。
- **架构权衡**：通过 `VITE_DEMO_MODE=true` 在构建期切换 `src/lib/demoApi.ts`（基于 `localStorage` 模拟全量 CRUD），一套代码同时支持 GitHub Pages 零成本在线体验与本地/云端全栈部署，且由 GitHub Actions CI 自动校验 `tsc --noEmit` 与 `vite build --mode demo`。
