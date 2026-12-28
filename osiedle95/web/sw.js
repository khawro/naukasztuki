/*
 * Gra w trybie offline: pliki ida z pamieci, a w tle sprawdzamy, czy na
 * serwerze nie ma nowszych - te zadzialaja od nastepnego uruchomienia.
 */

const CACHE = "osiedle95";
const FILES = [
  "./", "index.html", "manifest.webmanifest",
  ...["gfx", "font", "sprites", "props", "zima", "zima-sprite", "scenery", "level", "plansza1", "plansza2", "world", "audio", "stage", "input", "fx", "zima-widok", "view", "ui", "sceny", "game"].map((n) => `js/${n}.js`),
  ...[180, 192, 512].map((n) => `icons/icon-${n}.png`),
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (ev) => {
  const { request } = ev;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request, { cache: "no-cache" }).then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    });
    if (!hit) return fresh;
    ev.waitUntil(fresh.catch(() => {}));
    return hit;
  })());
});
