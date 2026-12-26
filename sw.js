// Keeps the whole site on the device. The build fills in the cache name and the files.
const CACHE = "structura-bc6ce7d5f0f5a450";
const FILES = ["./","app-749cd1df7dc80588.bin","assets/index-CbCCmDeM.css","assets/index-DPNSduJL.js","icon-180.png","icon-192.png","icon-512.png","icon.svg","manifest.webmanifest"];

self.addEventListener("install", (event) => {
  // "reload" skips the browser's own cache, which may hold files of an older version.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))));
  // Versions from before the login existed must not stay in use.
  event.waitUntil(holdsOpenVersion().then((found) => found && self.skipWaiting()));
});

async function holdsOpenVersion() {
  for (const name of await caches.keys()) {
    if (!name.startsWith("structura-") || name === CACHE) continue;
    const kept = await (await caches.open(name)).keys();
    if (kept.length && !kept.some(({ url }) => url.endsWith(".bin"))) return true;
  }
  return false;
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("structura-") && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// A new version waits until the user agrees, so that a page never mixes two versions.
self.addEventListener("message", (event) => {
  if (event.data === "use-new-version") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const home = new URL("./", self.registration.scope).href;
  const isHome = request.mode === "navigate" && [home, `${home}index.html`].includes(url.origin + url.pathname);
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(isHome ? home : request, { ignoreSearch: isHome })) ?? fetch(request)),
  );
});
