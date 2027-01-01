// The build injects VERSION and an exact content inventory.
const root = self.registration.scope,
  prefix = "lifecost:" + root + ":",
  cacheName = prefix + VERSION;
const index = root + "index.html";
const assets = new Map(
  Object.entries(inventory).map(([path, hash]) => [root + path, hash]),
);
async function verified(response, hash) {
  if (!response?.ok || response.redirected) return false;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await response.clone().arrayBuffer(),
  );
  return (
    Array.from(new Uint8Array(digest), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("") === hash
  );
}
async function fill(cache, url, hash) {
  const current = await cache.match(url);
  if (await verified(current, hash)) return current;
  const response = await fetch(url, { cache: "reload", redirect: "error" });
  if (!(await verified(response, hash))) throw Error("Inventory mismatch");
  await cache.put(url, response.clone());
  return response;
}
async function prepare() {
  const cache = await caches.open(cacheName);
  await Promise.all([...assets].map(([url, h]) => fill(cache, url, h)));
}
self.addEventListener("install", (event) => event.waitUntil(prepare()));
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      // One eager, self-contained JS graph. Open tabs keep running their own code.
      await self.clients.claim();
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
  if (event.data === "verify")
    event.waitUntil(
      prepare().then(
        () => event.ports[0].postMessage(VERSION),
        () => event.ports[0].postMessage(false),
      ),
    );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(root)) return;
  const url = req.mode === "navigate" ? index : req.url;
  if (!assets.has(url)) return;
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (c) => (await c.match(url)) ?? fill(c, url, assets.get(url))),
  );
});
