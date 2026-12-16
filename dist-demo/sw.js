// 极简 Service Worker：支持 PWA 安装与本地通知，不缓存 /api 保证双人数据实时性
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // 对 API 与上传图片直接走网络，避免缓存陈旧
  if (event.request.url.includes('/api/') || event.request.url.includes('/uploads/')) {
    return;
  }
});
