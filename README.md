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
