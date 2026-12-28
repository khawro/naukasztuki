/*
 * Gra w trybie offline. Kazda wersja ma wlasny, kompletny zestaw plikow: nowy
 * pobiera sie w tle i zastepuje poprzedni dopiero w calosci, wiec stary plik
 * nigdy nie spotka sie z nowym. Numer wersji to skrot z tresci plikow, wpisuje
 * go tools/wersja.js - bez tego telefony zostalyby przy poprzedniej grze.
 */

const VERSION = "5b2a5c3de5";
const CACHE = "osiedle95-" + VERSION;
const FILES = [
  "./", "index.html", "manifest.webmanifest",
  ...["gfx", "font", "sprites", "props", "zima", "zima-sprite", "scenery", "level", "plansza1", "plansza2", "world", "audio", "stage", "input", "fx", "zima-widok", "view", "ui", "sceny", "game"].map((n) => `js/${n}.js`),
  ...[180, 192, 512].map((n) => `icons/icon-${n}.png`),
];

self.addEventListener("install", (ev) => {
  const files = FILES.map((f) => new Request(f, { cache: "no-cache" }));
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => ev.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k.startsWith("osiedle95") && k !== CACHE);
  await Promise.all(old.map((k) => caches.delete(k)));
  await self.clients.claim();
  // pierwsza wydana wersja gry nie umie odswiezyc sie sama (kolejne: Game.offline)
  if (old.includes("osiedle95")) (await self.clients.matchAll({ type: "window" })).forEach((c) => c.navigate(c.url).catch(() => {}));
})()));

self.addEventListener("fetch", (ev) => {
  const { request } = ev;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  ev.respondWith(caches.open(CACHE).then((c) => c.match(request, { ignoreSearch: true })).then((hit) => hit || fetch(request)));
});
