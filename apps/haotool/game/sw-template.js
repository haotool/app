/* global self, URL, caches, fetch, Response */
// Only this game controls its cache. Do not touch the root site's Workbox entries.
const prefix = 'haotool-revuelto-';
const name = prefix + '__REV__';
const url = (path) => new URL(path, self.registration.scope).href;
const assets = [];
const shell = [
  './',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  ...assets,
].map(url);
self.addEventListener('install', (event) => event.waitUntil(install()));
async function install() {
  const cache = await caches.open(name);
  let cursor = 0;
  async function load() {
    while (cursor < shell.length) {
      const path = shell[cursor++];
      const response = await fetch(path, { cache: 'reload', credentials: 'same-origin' });
      if (!response.ok || response.type !== 'basic') throw Error('Missing ' + path);
      if (path === shell[0]) {
        const html = await response.clone().text();
        if (!html.includes('name="revuelto-shell"') || !html.includes(assets[0]))
          throw Error('Outdated game shell');
      } else if (response.headers.get('content-type')?.includes('text/html'))
        throw Error('Unexpected HTML ' + path);
      await cache.put(path, response);
    }
  }
  await Promise.all(Array.from({ length: 6 }, load));
  await self.skipWaiting();
}
self.addEventListener('activate', (event) => event.waitUntil(activate()));
async function activate() {
  for (const key of await caches.keys())
    if (key.startsWith(prefix) && key !== name) await caches.delete(key);
  await self.clients.claim();
}
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.mode === 'navigate') {
    u.search = '';
    u.hash = '';
    if (u.href === url('time-trial/') || u.href === url('time-trial/index.html')) {
      event.respondWith(Response.redirect(url('?track=tw21&event=tw21')));
      return;
    }
    if (u.href === url('index.html')) u.href = shell[0];
  }
  if (!shell.includes(u.href)) return;
  event.respondWith(
    caches.open(name).then(async (cache) => (await cache.match(u.href)) || fetch(req)),
  );
});
