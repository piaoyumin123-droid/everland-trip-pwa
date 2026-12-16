# 验收记录：爱宝乐园 V1

## 1. 构建与静态检查
- `npx tsc --noEmit`：Exit Code `0`
- `npm run build` (`vite build`)：Exit Code `0`，生成 `dist/index.html`、`dist/assets/*`

## 2. API 冒烟测试（`http://127.0.0.1:3000`）
- `GET /api/bootstrap`：HTTP `200`，返回默认纪念日 `2026-08-26` 与成员 `me`（小朴）/ `partner`（爱宝）
- `GET /api/places/search?q=seoul`：HTTP `200`
- `POST /api/pokes`：HTTP `200`，返回最新互戳次数

## 3. Playwright 移动端验收（`390x844`）
- 身份选择页 → 点击「我是小朴」→ 进入首页「我们」（95 天倒计时、首尔/示例城市双卡实时时间与天气、时差标签、戳一戳）
- 切换「食记」Tab 与「一起」Tab 渲染正常
- `browser_console_messages`：`Total messages: 0 (Errors: 0, Warnings: 0)`
- `browser_network_requests`：全部 HTTP `200 OK`
