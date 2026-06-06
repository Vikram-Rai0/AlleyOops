// src/sw.js — AlleyOops custom service worker
import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";

// Vite injects the precache manifest here at build time
precacheAndRoute(self.__WB_MANIFEST || []);
cleanupOutdatedCaches();

// ── Push notification handler ──────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "New Booking", body: event.data.text() };
  }

  const {
    title     = "New Booking",
    body      = "",
    url       = "/admin/bookings",
    bookingId,
  } = data;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon:     "/icons/icon-192.png",
      badge:    "/icons/badge-72.png",
      tag:      bookingId ? `booking-${bookingId}` : "alleyoops",
      renotify: !!bookingId, // vibrate again for each distinct booking
      data:     { url },
    })
  );
});

// ── Notification click handler ─────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url ?? "/admin/bookings";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Focus existing admin tab if open
        for (const client of clientList) {
          if (client.url.includes("/admin") && "focus" in client) {
            return client.focus().then(() => client.navigate(targetUrl));
          }
        }
        return clients.openWindow(targetUrl);
      })
  );
});