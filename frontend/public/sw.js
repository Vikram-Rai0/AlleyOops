import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from "workbox-precaching";
import { clientsClaim } from "workbox-core";
import { registerRoute, NavigationRoute } from "workbox-routing";
import { CacheFirst } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";

// ── DO NOT call self.skipWaiting() here ───────────────────────
// Calling it unconditionally was killing in-flight /api/slots fetches
// on every deploy and silently revoking push subscriptions.

precacheAndRoute(self.__WB_MANIFEST || []);
cleanupOutdatedCaches();

// SPA routes must fall back to the precached app shell on iOS PWA launches.
registerRoute(
  new NavigationRoute(createHandlerBoundToURL("/index.html"))
);

// ── Claim tabs immediately on activation ──────────────────────
// Must be called at module scope — clientsClaim() returns undefined,
// chaining .then() on it was causing the TypeError in production.
clientsClaim();

// ── Only take over when the React app says it's safe ──────────
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// ── After activation: tell React to refetch ───────────────────
// clientsClaim() above already handles claiming open tabs.
// This listener just broadcasts SW_ACTIVATED so React can refetch stale data.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clientList) => {
      clientList.forEach((client) =>
        client.postMessage({ type: "SW_ACTIVATED" })
      );
    })
  );
});

// ── Browser rotated the push subscription ────────────────────
// Chrome/Firefox can swap the endpoint silently (key rotation).
// Tell React so it can silently re-register.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clientList) => {
      clientList.forEach((client) =>
        client.postMessage({ type: "PUSH_SUBSCRIPTION_LOST" })
      );
    })
  );
});

// ── Font cache ────────────────────────────────────────────────
registerRoute(
  ({ request }) => request.destination === "font",
  new CacheFirst({
    cacheName: "fonts-v1",
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  })
);

// ── Push notification handler ─────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data;
  try { data = event.data.json(); }
  catch { data = { title: "New Booking", body: event.data.text() }; }

  const { title = "New Booking", body = "", url = "/admin/bookings", bookingId } = data;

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

// ── Notification click ────────────────────────────────────────
// ── Notification click ────────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url ?? "/admin/bookings";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes("/admin") && "focus" in client) {
          return client.focus().then(() => client.navigate(targetUrl));
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});