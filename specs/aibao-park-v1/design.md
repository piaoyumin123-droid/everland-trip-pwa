# 技术设计说明书：爱宝乐园 V1（aibao-park-v1）

## 1. 技术栈与 Context7 文档核验
- **前端**：Vite + React 19 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
  - Context7 核验（`/tailwindlabs/tailwindcss.com`）：在 `vite.config.ts` 中引入 `tailwindcss()` 插件，并在 `src/index.css` 顶部使用 `@import "tailwindcss";`，无需旧版 `tailwind.config.js`。
- **后端**：Hono + `@hono/node-server` + Node 24 内置 `node:sqlite` (`DatabaseSync`)
  - Context7 核验（`/websites/hono_dev`）：使用 `serve(app)` 启动 Node 服务，使用 `import { serveStatic } from '@hono/node-server/serve-static'` 配合 `root` 路径提供 `/uploads/*` 与 `dist/*` 静态资源。

## 2. 数据库 Schema (`data/aibao.db`)
- `app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
  - 种子键：`anniversary_date='2026-08-26'`, `next_meet_date='2026-12-19'`, `next_meet_label='下次见面'`
- `members (id TEXT PRIMARY KEY, name TEXT, city TEXT, timezone TEXT, lat REAL, lng REAL, temp REAL, weather_code INTEGER, is_day INTEGER, status TEXT, status_note TEXT, updated_at TEXT)`
  - 种子成员：`me`（小朴，首尔 `Asia/Seoul`）、`partner`（爱宝，示例城市 `Asia/Shanghai`）
- `pokes (id INTEGER PRIMARY KEY AUTOINCREMENT, from_id TEXT, message TEXT, created_at TEXT)`
- `meal_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, member_id TEXT, photo_url TEXT, caption TEXT, place_name TEXT, place_address TEXT, lat REAL, lng REAL, created_at TEXT)`
- `meal_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER, member_id TEXT, content TEXT, created_at TEXT)`
- `shared_items (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT, title TEXT, note TEXT, completed INTEGER, created_by TEXT, created_at TEXT)`

## 3. REST API 契约
- `GET /api/bootstrap`：聚合返回 `{ settings, members, pokeStats, meals, sharedItems }`
- `PATCH /api/settings`：更新 `anniversary_date` / `next_meet_date` / `next_meet_label`
- `PATCH /api/members/:id/profile`：更新 `name` / `status` / `status_note`
- `POST /api/members/:id/location`：更新坐标/城市并刷新 Open-Meteo 实时天气与时区
- `POST /api/pokes`：新增戳一戳记录并返回最新 `pokeStats`
- `GET /api/places/search?q=...&lat=...&lng=...`：跨境双引擎（AMAP_KEY 优先高德，否则 Photon OSM）地点搜索
- `POST /api/meals` / `DELETE /api/meals/:id`：图片上传（支持 base64 JSON 或 multipart）存 `data/uploads/` 并管理打卡
- `POST /api/meals/:id/comments` / `DELETE /api/comments/:id`：打卡评论增删
- `POST /api/items` / `PATCH /api/items/:id` / `DELETE /api/items/:id`：共享清单增改删
