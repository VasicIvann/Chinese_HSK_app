/* Service worker: opens the site without a connection, keeps the heavy files, shows the reminders.
   Pages and the API always come from the network: nothing here can show an old version of the site.
   Registered by lib/pwa.ts. */

const PAGE = "page-2";
const FILES = "files-1";
const OFFLINE = "/offline.html";
const PRECACHE = [OFFLINE, "/offline-words.json", "/icon-192.png"];
// Files that never change under the same name.
const KEPT = /^\/(_next\/static|card-art|strokes|ranks|designs)\//;
const MAX_FILES = 700;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== PAGE && n !== FILES).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

async function keep(request) {
  const cache = await caches.open(FILES);
  const kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.status === 200 && response.type === "basic") {
    const copy = response.clone();
    // A full disk must not break the page.
    cache
      .put(request, copy)
      .then(() => (Math.random() < 0.05 ? trim(cache) : undefined))
      .catch(() => undefined);
  }
  return response;
}

async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_FILES)).map((key) => cache.delete(key)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE).then((page) => page || Response.error())));
  } else if (KEPT.test(url.pathname)) {
    event.respondWith(keep(request));
  } else if (PRECACHE.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(url.pathname).then((file) => file || Response.error())));
  }
});

self.addEventListener("push", (event) => {
  let content = {};
  try {
    content = event.data ? event.data.json() : {};
  } catch {
    // Not ours: shown with the name of the site only.
  }
  event.waitUntil(
    self.registration.showNotification(content.title || "HSK Trainer", {
      body: content.body || "",
      icon: "/icon-192.png",
      // White shape on a transparent background, for the status bar.
      badge: "/badge.png",
      tag: content.tag || "hsk",
      data: { url: typeof content.url === "string" && content.url.startsWith("/") ? content.url : "/comprehension" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/comprehension", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      for (const client of windows) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        try {
          await client.focus();
          // Someone in the middle of a quiz stays there; elsewhere, the page asked for opens.
          return;
        } catch {
          // This window cannot be brought to the front: another one, or a new one.
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
