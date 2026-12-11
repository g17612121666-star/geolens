/**
 * The offline service worker (public/sw.js), run against a small stand-in for the browser's
 * Cache Storage: hashed build files come from the cache with no network request, every cache
 * keeps a bounded number of files with the least recently used dropped first, and a new version
 * drops the caches of earlier ones.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const ORIGIN = "https://geolens.test";

/** Cache Storage as the spec orders it: put replaces a stored request and moves it to the end. */
class FakeCache {
  entries = [];
  async match(request) {
    const url = typeof request === "string" ? request : request.url;
    return this.entries.find((e) => e.url === url)?.response.clone();
  }
  async put(request, response) {
    await response.arrayBuffer(); // a put reads the whole body
    this.entries = this.entries.filter((e) => e.url !== request.url);
    this.entries.push({ url: request.url, response: new Response("cached") });
  }
  async addAll() {}
  async keys() {
    return this.entries.map((e) => new Request(e.url));
  }
  async delete(request) {
    const before = this.entries.length;
    this.entries = this.entries.filter((e) => e.url !== request.url);
    return this.entries.length < before;
  }
}

/** A worker started fresh, as the browser does after a while, over the caches already stored. */
function worker(stores = new Map()) {
  const listeners = {};
  const fetched = [];
  const self = {
    location: new URL(ORIGIN),
    addEventListener: (type, fn) => (listeners[type] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const context = vm.createContext({
    self,
    caches: {
      open: async (name) => {
        if (!stores.has(name)) stores.set(name, new FakeCache());
        return stores.get(name);
      },
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
    },
    fetch: async (request) => {
      fetched.push(request.url);
      const response = new Response("fresh");
      Object.defineProperty(response, "type", { value: "basic" });
      return response;
    },
    Response,
    Request,
    URL,
    Map,
    Set,
    Promise,
  });
  vm.runInContext(SOURCE, context);

  /** Sends one event and waits until the worker has finished everything it started for it. */
  async function dispatch(type, init = {}) {
    const pending = [];
    let response;
    const event = {
      ...init,
      waitUntil: (p) => pending.push(p),
      respondWith: (p) => (response = p),
    };
    listeners[type](event);
    const result = await response;
    for (let i = 0; i < pending.length; i++) await pending[i]; // waitUntil may add more
    await new Promise((r) => setTimeout(r, 0)); // the trim that follows a put
    return result;
  }
  const get = (path) =>
    dispatch("fetch", { request: new Request(ORIGIN + path, { mode: "no-cors" }) });
  const stored = (name) => stores.get(name)?.entries.map((e) => new URL(e.url).pathname) ?? [];
  return { dispatch, get, fetched, stores, stored };
}

const cacheName = (kind) => {
  const version = SOURCE.match(/const VERSION = "([^"]+)"/)[1];
  return `geolens-${kind}-${version}`;
};
const limit = (kind) => {
  const name = kind.toUpperCase();
  return Number(SOURCE.match(new RegExp(`\\[${name}\\]: (\\d+)`))[1]);
};

test("a stored hashed build file is served with no network request", async () => {
  const sw = worker();
  await sw.get("/assets/main-abc123.js");
  assert.deepEqual(sw.fetched, [`${ORIGIN}/assets/main-abc123.js`]);
  const again = await sw.get("/assets/main-abc123.js");
  assert.equal(await again.text(), "cached");
  assert.equal(sw.fetched.length, 1, "the second request went to the network");
});

test("other static files come from the cache and are refreshed behind it", async () => {
  const sw = worker();
  await sw.get("/photos/verified/a.webp");
  const again = await sw.get("/photos/verified/a.webp");
  assert.equal(await again.text(), "cached");
  assert.equal(sw.fetched.length, 2);
});

test("the build cache is bounded and drops the least recently used files first", async () => {
  const first = worker();
  const max = limit("build");
  for (let i = 0; i < max; i++) await first.get(`/assets/old-${i}.js`);
  // A later visit, after a deploy: one old file is still in use, ten new ones arrive.
  const sw = worker(first.stores);
  await sw.get("/assets/old-0.js");
  assert.equal(sw.fetched.length, 0);
  for (let i = 0; i < 10; i++) await sw.get(`/assets/new-${i}.js`);
  const kept = sw.stored(cacheName("build"));
  assert.equal(kept.length, max);
  assert.ok(kept.includes("/assets/old-0.js"), "a file still in use was dropped");
  for (let i = 1; i <= 10; i++) assert.ok(!kept.includes(`/assets/old-${i}.js`), `old-${i}`);
  assert.ok(kept.includes("/assets/new-9.js"));
});

test("photos and other files are bounded too", async () => {
  const sw = worker();
  const max = limit("files");
  for (let i = 0; i < max + 5; i++) await sw.get(`/photos/verified/p${i}.webp`);
  const kept = sw.stored(cacheName("files"));
  assert.equal(kept.length, max);
  assert.equal(kept[0], "/photos/verified/p5.webp");
});

test("a new version drops the caches of earlier versions", async () => {
  const old = ["geolens-pages-v3", "geolens-assets-v3", "other-site-cache"];
  const sw = worker(new Map(old.map((name) => [name, new FakeCache()])));
  await sw.get("/assets/main-abc123.js");
  await sw.dispatch("activate");
  assert.deepEqual([...sw.stores.keys()].sort(), [cacheName("build"), "other-site-cache"].sort());
});
