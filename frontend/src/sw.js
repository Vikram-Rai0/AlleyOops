// src/sw.js — AlleyOops service worker
import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { clientsClaim } from "workbox-core";
import { registerRoute } from "workbox-routing";
import { CacheFirst } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";

// ── Activation ────────────────────────────────────────────────
self.skipWaiting();   // replace old SW immediately on deploy
clientsClaim();       // take control of all open tabs right away

// ── Precache (Vite injects manifest at build time) ────────────
precacheAndRoute(self.__WB_MANIFEST || []);
cleanupOutdatedCaches();

// ── Runtime font cache (fallback if precache misses) ──────────
registerRoute(
  ({ request }) => request.destination === "font",
  new CacheFirst({
    cacheName: "fonts-v1",
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
      }),
    ],
  })
);

// ── Push notification handler ─────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "New Booking", body: event.data.text() };
  }

  const {
    title = "New Booking",
    body = "",
    url = "/admin/bookings",
    bookingId,
  } = data;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icons/logo.jpg",
      badge: "/icons/logo.jpg",
      tag: bookingId ? `booking-${bookingId}` : "alleyoops",
      renotify: !!bookingId,
      data: { url },
    })
  );
});

// ── Notification click handler ────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url ?? "/admin/bookings";

  event.waitUntil(
    /* global clients */
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes("/admin") && "focus" in client) {
            return client.focus().then(() => client.navigate(targetUrl));
          }
        }
        return clients.openWindow(targetUrl);
      })
  );
});