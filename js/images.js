/*
 * Pobieranie reprodukcji obrazow z Wikipedii.
 *
 * Aplikacja nie trzyma plikow graficznych w repozytorium - adresy zdjec sa
 * rozwiazywane w przegladarce przez API Wikipedii i zapamietywane w
 * localStorage, wiec kolejne sesje startuja natychmiast.
 *
 * Kolejnosc prob dla kazdego obrazu:
 *   1. dokladny tytul artykulu (z podazaniem za przekierowaniami),
 *   2. wyszukiwarka Wikipedii w tym samym jezyku,
 *   3. wyszukiwarka w drugim jezyku (pl <-> en).
 */

const ImageService = (() => {
  const CACHE_KEY = "naukasztuki.images.v1";
  const CACHE_TTL = 1000 * 60 * 60 * 24 * 30; // 30 dni
  const THUMB_SIZE = 1000;

  let cache = {};
  try {
    cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
  } catch (err) {
    cache = {};
  }

  let saveTimer = null;
  function saveCache() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch (err) {
        /* brak miejsca albo tryb prywatny - dzialamy bez cache */
      }
    }, 300);
  }

  function api(lang, params) {
    const url = new URL(`https://${lang}.wikipedia.org/w/api.php`);
    const all = Object.assign({ action: "query", format: "json", origin: "*" }, params);
    Object.keys(all).forEach((k) => url.searchParams.set(k, all[k]));
    return fetch(url.toString(), { mode: "cors" }).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function firstThumb(data) {
    const pages = data && data.query && data.query.pages;
    if (!pages) return null;
    const found = Object.keys(pages)
      .map((k) => pages[k])
      .find((page) => page.thumbnail && page.thumbnail.source);
    return found ? found.thumbnail.source : null;
  }

  function byTitle(lang, title) {
    return api(lang, {
      titles: title,
      redirects: 1,
      prop: "pageimages",
      piprop: "thumbnail",
      pithumbsize: THUMB_SIZE,
    }).then(firstThumb);
  }

  function bySearch(lang, query) {
    return api(lang, {
      generator: "search",
      gsrsearch: query,
      gsrlimit: 3,
      prop: "pageimages",
      piprop: "thumbnail",
      pithumbsize: THUMB_SIZE,
    }).then(firstThumb);
  }

  /** Zwraca adres reprodukcji albo null, jesli nie udalo sie jej znalezc. */
  async function resolve(painting) {
    const key = String(painting.id);
    const hit = cache[key];
    if (hit && Date.now() - hit.t < CACHE_TTL) return hit.url;

    const lang = painting.lang || "en";
    const other = lang === "pl" ? "en" : "pl";
    const searchTerm = `${painting.orig || painting.pl} ${painting.artist}`;

    const attempts = [
      () => byTitle(lang, painting.wiki),
      () => bySearch(lang, searchTerm),
      () => bySearch(other, `${painting.pl} ${painting.artist}`),
    ];

    for (const attempt of attempts) {
      try {
        const url = await attempt();
        if (url) {
          cache[key] = { url, t: Date.now() };
          saveCache();
          return url;
        }
      } catch (err) {
        /* np. brak sieci - probujemy dalej, a na koncu zwracamy null */
      }
    }
    return null;
  }

  /** Wczytuje obrazek do pamieci przegladarki, zeby pytanie pojawilo sie od razu. */
  function preload(painting) {
    return resolve(painting).then((url) => {
      if (!url) return null;
      return new Promise((done) => {
        const img = new Image();
        img.onload = () => done(url);
        img.onerror = () => done(url); // i tak pokazemy fallback w UI
        img.src = url;
      });
    });
  }

  function clearCache() {
    cache = {};
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (err) {
      /* ignorujemy */
    }
  }

  return { resolve, preload, clearCache };
})();
