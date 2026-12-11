/* Geolens offline support.
 * Pages: network first, so a new deploy is always used when online; the last copy is kept for offline use.
 * Static files are kept after the first visit: hashed build files are served from the cache with no
 * network request, others from the cache while a fresh copy is fetched in the background.
 * Each cache keeps a set number of files and drops the ones used least recently, so the build files
 * of earlier deploys, which no new page asks for, are the first to go.
 * Nothing from other sites (map tiles, weather, video) is stored. */
const VERSION = "v4";
const PAGES = `geolens-pages-${VERSION}`;
const BUILD = `geolens-build-${VERSION}`; // /assets/: names carry a content hash, so never change
const FILES = `geolens-files-${VERSION}`; // photos, textures, maps, fonts: same name when updated
const CACHES = [PAGES, BUILD, FILES];
const ASSET_PATH = /^\/(assets|fonts|textures|terrain|photos|models|geo|icons|hdri|maplibre)\//;
// One full build is about 400 files; photos are the 640 or 960 px copies, about 100 KB each.
const LIMITS = { [PAGES]: 120, [BUILD]: 500, [FILES]: 300 };

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(["/", "/explore"]))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

// A new VERSION drops every older Geolens cache, with whatever earlier deploys left in it.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("geolens-") && !CACHES.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Cache keys keep the order they were stored in, and storing a key again moves it to the end, so
// the first keys are the ones used least recently. A trim already running covers later calls.
const trimming = new Map();
function trim(cacheName) {
  if (!trimming.has(cacheName)) {
    trimming.set(
      cacheName,
      (async () => {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        for (const key of keys.slice(0, Math.max(0, keys.length - LIMITS[cacheName])))
          await cache.delete(key);
      })()
        .catch(() => undefined)
        .finally(() => trimming.delete(cacheName)),
    );
  }
  return trimming.get(cacheName);
}

async function store(cacheName, request, response) {
  const cache = await caches.open(cacheName);
  await cache.put(request, response);
  trim(cacheName);
}

const OFFLINE_HTML = `<!doctype html><html lang="en-US"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Geolens</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07090c;color:#e8eeeb;font:17px/1.6 system-ui,sans-serif;padding:24px}main{max-width:32rem}h1{font:600 2rem Georgia,serif;margin:0 0 .5rem}a{color:#3ee0c6}</style><main><h1>You are offline</h1><p>This page has not been opened on this device yet, so it is not saved for offline use. Labs and pages you have opened before still work without a connection.</p><p><a href="/">Back to the home page</a></p></main></html>`;

async function page(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") await store(PAGES, request, response.clone());
    return response;
  } catch {
    const cached =
      (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
    return (
      cached ||
      new Response(OFFLINE_HTML, {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      })
    );
  }
}

// Build files stored or moved to the end since this worker started, so each moves once at most.
const used = new Set();

// Hashed build files never change: a stored copy is used with no network request. Other static
// files keep their names when updated, so they are served from the cache and refreshed behind it.
async function asset(request, event) {
  const immutable = new URL(request.url).pathname.startsWith("/assets/");
  const cacheName = immutable ? BUILD : FILES;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached && immutable) {
    if (!used.has(request.url)) {
      used.add(request.url);
      event.waitUntil(store(cacheName, request, cached.clone()).catch(() => undefined));
    }
    return cached;
  }
  const refresh = fetch(request).then((response) => {
    if (response.ok && response.type === "basic") {
      if (immutable) used.add(request.url);
      event.waitUntil(store(cacheName, request, response.clone()).catch(() => undefined));
    }
    return response;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh.catch(() => Response.error());
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(page(request));
    return;
  }
  if (ASSET_PATH.test(url.pathname) && !request.headers.has("range")) {
    event.respondWith(asset(request, event));
  }
});
