// The production build prepends a table of same-origin artwork paths, sizes
// and content digests. Never intercept HTML, JS, version checks or saves.
const cacheName = "oathbound-visuals-v1";
const key = (path) => path + "?art=" + artwork[path][1];
const pending = new Map();
const queue = [];
let active = 0;
async function limited(work) {
  if (active >= 2) await new Promise((resolve) => queue.push(resolve));
  else active++;
  try {
    return await work();
  } finally {
    const next = queue.shift();
    if (next) next();
    else active--;
  }
}

self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([self.clients.claim(), prune().catch(() => {})]));
});

async function prune() {
  const cache = await caches.open(cacheName);
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (
      !artwork[url.pathname] ||
      url.pathname + url.search !== key(url.pathname)
    )
      await cache.delete(request);
  }
}

async function download(path) {
  const [size, digest] = artwork[path];
  for (let attempt = 0; ; attempt++) {
    const abort = new AbortController();
    // A long download is fine while bytes are arriving. Allow a slower
    // connection more time to start on each retry, without holding one of
    // the two model slots for 90 seconds after a connection goes silent.
    const idle = [10000, 18000, 30000][attempt];
    let last = performance.now();
    function check() {
      const remaining = idle - (performance.now() - last);
      if (remaining > 0) timeout = setTimeout(check, remaining);
      else abort.abort();
    }
    let timeout = setTimeout(check, idle);
    try {
      const response = await fetch(path, {
        cache: attempt ? "reload" : "default",
        signal: abort.signal,
      });
      if (response.status !== 200) throw Error("Art unavailable");
      // A stream can break after a 200 response. Do not expose partial bytes
      // to WebGL, the image decoder or a later play session.
      const reader = response.body.getReader();
      const bytes = new Uint8Array(size);
      let offset = 0;
      last = performance.now();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value.byteLength) continue;
        last = performance.now();
        if (offset + value.byteLength > size) throw Error("Oversized file");
        bytes.set(value, offset);
        offset += value.byteLength;
      }
      clearTimeout(timeout);
      if (offset !== size) throw Error("Incomplete file");
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("") !==
        digest
      )
        throw Error("Unexpected art revision");
      return new Response(bytes, {
        headers: {
          "Content-Type":
            response.headers.get("content-type") || "application/octet-stream",
          "Content-Length": String(size),
        },
      });
    } catch (error) {
      abort.abort();
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    } finally {
      clearTimeout(timeout);
    }
  }
}

async function load(path) {
  const cache = await caches.open(cacheName).catch(() => undefined);
  const cached = await cache?.match(key(path)).catch(() => undefined);
  if (cached) return { response: cached, stored: true };
  // External face and cloth maps share the model download budget.
  const response =
    path.endsWith(".glb") || path.startsWith("/knights/")
      ? await limited(() => download(path))
      : await download(path);
  // A full or disabled cache must never prevent play.
  let stored = false;
  if (cache) {
    try {
      // Leave headroom for campaign saves, which share this origin's quota.
      const estimate = await navigator.storage?.estimate?.();
      if (
        estimate &&
        estimate.quota - estimate.usage < artwork[path][0] + 32 * 1024 * 1024
      )
        return { response, stored: false };
      await cache.put(key(path), response.clone());
      stored = true;
    } catch {}
  }
  return { response, stored };
}

function asset(path) {
  if (!pending.has(path))
    pending.set(
      path,
      load(path).finally(() => pending.delete(path)),
    );
  return pending.get(path);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (
    req.method !== "GET" ||
    req.mode === "navigate" ||
    req.headers.has("range")
  )
    return;
  const url = new URL(req.url);
  if (
    url.origin !== self.location.origin ||
    url.search ||
    !artwork[url.pathname]
  )
    return;
  event.respondWith(
    asset(url.pathname).then(({ response }) => response.clone()),
  );
});

async function inventory() {
  const cache = await caches.open(cacheName);
  const keys = new Set((await cache.keys()).map((request) => request.url));
  return Object.entries(artwork).map(([path, [size]]) => ({
    path,
    size,
    stored: keys.has(self.location.origin + key(path)),
  }));
}

self.addEventListener("message", (event) => {
  const port = event.ports[0];
  const { type, path } = event.data || {};
  if (!port) return;
  if (type === "inventory") {
    event.waitUntil(
      inventory()
        .then((items) => port.postMessage({ items }))
        .catch(() => port.postMessage({ error: "storage" })),
    );
  } else if (type === "save" && Object.hasOwn(artwork, path)) {
    event.waitUntil(
      asset(path)
        .then(({ stored }) =>
          port.postMessage(stored ? {} : { error: "storage" }),
        )
        .catch(() => port.postMessage({ error: "network" })),
    );
  }
});
