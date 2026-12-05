/* 闯关学习台 Service Worker：离线可打开 + 秒开。
   index.html 是单文件（CSS / JS 全内联），所以只要缓存这一个文件就能离线跑完整套功能；
   学习记录、笔记、高亮都在 localStorage 里，不走网络。
   策略：同源 GET 一律「先网络、失败回落缓存」，保证发新版后能立刻更新，断网时照常用。 */
const CACHE = 'learning-coach-v5';
const QS = self.location.search || '';   // 分享网关的 sharecode 必须一路带着
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './icon-maskable-512.png'].map(u => u + QS);

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;        // 外部接口（模型 API 等）不拦

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
