/* eslint-disable no-undef */
/**
 * Service worker DAPuK.
 * - Network-first untuk aset/shell (hindari chunk stale).
 * - Web Push notification handler (FCM/WebPush).
 */

const VERSION = "v6";
const CACHE_NAME = `dapuk-shell-${VERSION}`;
const MEDIA_CACHE = `dapuk-media-${VERSION}`;
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/theme-init.js",
  "/dapuk.webp",
  "/dapuk.svg",
  "/dapuk-og.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data === "CLEAR_CACHE") {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))));
  }
});

function isCacheable(res) {
  return res && res.ok && (res.type === "basic" || res.type === "default");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Cache-first untuk gambar Cloudinary (hemat bandwidth/cost, cepat saat dibuka ulang)
  if (url.origin === "https://res.cloudinary.com" && (request.destination === "image" || /\.(?:png|jpg|jpeg|webp|gif|svg)(?:\?|$)/i.test(url.pathname))) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const res = await fetch(request);
        if (res && res.ok) cache.put(request, res.clone()).catch(() => undefined);
        return res;
      }).catch(() => fetch(request))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/__/")) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(request)
      .then((res) => {
        if (isCacheable(res)) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          return (await caches.match("/index.html")) || (await caches.match("/")) || new Response("<h1>Offline</h1><p>Sambungan tidak tersedia.</p>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
        }
        return Response.error();
      }),
  );
});

// ─── Web Push / FCM ────────────────────────────────────────────────────────
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { notification: { title: "DAPuK Sampung", body: event.data?.text() || "Ada pembaruan baru." } };
  }

  const n = payload.notification || payload || {};
  const title = n.title || payload.title || "DAPuK Sampung";
  const body = n.body || payload.body || "Ada pembaruan disposisi.";
  const targetUrl = payload.url || (payload.data && payload.data.url) || n.click_action || "/";
  const options = {
    body,
    icon: n.icon || "/dapuk.webp",
    badge: n.badge || "/dapuk.webp",
    tag: payload.tag || n.tag || "dapuk-notification",
    renotify: true,
    requireInteraction: false,
    vibrate: [120, 60, 120, 60, 120],
    data: { url: targetUrl, ...(payload.data || {}) },
    actions: [{ action: "open", title: "Buka" }, { action: "dismiss", title: "Tutup" }],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;
  const target = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        try {
          const clientUrl = new URL(client.url);
          const targetUrl = new URL(target, self.location.origin);
          if (clientUrl.origin === targetUrl.origin && "focus" in client) {
            if (client.navigate) client.navigate(targetUrl.href).catch(() => undefined);
            return client.focus();
          }
        } catch {
          // ignore
        }
      }
      return self.clients.openWindow ? self.clients.openWindow(target) : undefined;
    }),
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // Browser may rotate subscription; client will resubscribe on next activate.
  event.waitUntil(self.registration.showNotification("DAPuK Sampung", {
    body: "Langganan notifikasi perlu diaktifkan kembali.",
    icon: "/dapuk.webp",
    badge: "/dapuk.webp",
    data: { url: "/pengaturan" },
  }).catch(() => undefined));
});
