// Star Rush service worker — офлайн-режим. При обновлении игры увеличьте номер версии.
const CACHE = 'star-rush-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const CROSS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'upload.wikimedia.org', 'www.gstatic.com'];

// картинки Noto Emoji (спрайты, аватарки, темы) — кладём в кэш сразу, чтобы они были и без интернета
const EMOJI = [
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f300/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f30c/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f319/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f31f/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f320/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f3f9/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f409/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f423/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f451/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f47e/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f48e/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f4a3/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f4dd/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f525/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f52d/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f60e/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f680/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f6e1/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f6f8/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f977/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f984/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f985/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f989/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f9d1_200d_1f680/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f9d8/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f9d9/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f9e4/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1f9f2/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1fa82/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/1fa90/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2604/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/26a1/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2744/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2764/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2b1c/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2b50/512.webp",
 "https://fonts.gstatic.com/s/e/notoemoji/latest/2b50/512.gif"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL);
    // не критично: если картинка не загрузилась, установка не ломается
    await Promise.allSettled(EMOJI.map(u => fetch(new Request(u, {mode: 'no-cors'})).then(r => c.put(u, r))));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // страница: сначала сеть (чтобы приходили обновления), без интернета — из кэша
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // всё остальное — только свои файлы и разрешённые внешние (шрифты, картинки, Firebase JS).
  // Запросы Firestore и входа Google не трогаем.
  if (u.origin !== location.origin && !CROSS.includes(u.hostname)) return;
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});