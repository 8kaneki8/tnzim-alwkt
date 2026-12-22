const CACHE_NAME = 'hayati-planner-v105';
const CORE_ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './enhancements.js', './enhancements-v2.js', './enhancements-v3.js', './quran-wird-data.js', './quran-wird.js', './supabase-config.js', './cloud-sync.js', './account-admin.js', './task-ux.js', './analytics-pro.js', './task-tools.js', './adhkar.js', './smart-planner.js', './prayer-times.js', './theme-motion.js'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function injectEnhancements(response) {
  if (!response || !response.ok) return response;
  const html = await response.text();
  if (html.includes('enhancements.js')) return new Response(html, {status: response.status, statusText: response.statusText, headers: response.headers});
  const updated = html.replace('</body>', '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script src="./supabase-config.js?v=1"></script><script src="./cloud-sync.js?v=4"></script><script src="./enhancements.js?v=26"></script><script src="./enhancements-v2.js?v=16"></script><script src="./enhancements-v3.js?v=9"></script><script src="./quran-wird-data.js?v=1"></script><script src="./quran-wird.js?v=17"></script><script src="./account-admin.js?v=1"></script><script src="./task-ux.js?v=3"></script><script src="./analytics-pro.js?v=2"></script><script src="./task-tools.js?v=4"></script><script src="./adhkar.js?v=24"></script><script src="./smart-planner.js?v=4"></script><script src="./prayer-times.js?v=5"></script><script src="./theme-motion.js?v=2"></script></body>');
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.set('content-type', 'text/html; charset=utf-8');
  return new Response(updated, {status: response.status, statusText: response.statusText, headers});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(injectEnhancements)
        .then(async response => {
          if (response && response.ok) {
            const copy = response.clone();
            const cache = await caches.open(CACHE_NAME);
            await cache.put('./index.html', copy);
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request, {ignoreSearch:true}).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
