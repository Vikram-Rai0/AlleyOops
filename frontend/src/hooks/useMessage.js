import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

// Handles messages broadcast by the service worker.
// Mount this once in AdminLayout — it must stay alive across pages.
export function useSWMessages({ subscribeToPush }) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handler = (event) => {
      if (!event.data?.type) return;

      switch (event.data.type) {
        // New SW activated after a deploy → refetch slots so admin
        // never sees stale data without a manual refresh.
        case "SW_ACTIVATED":
          qc.invalidateQueries({ queryKey: ["slots"] });
          break;

        // Browser rotated the push subscription (key rotation or
        // SW replacement) → silently re-register so the admin
        // keeps receiving booking notifications.
        case "PUSH_SUBSCRIPTION_LOST":
          if (
            Notification.permission === "granted" &&
            typeof subscribeToPush === "function"
          ) {
            subscribeToPush().catch(() => {});
          }
          break;

        default:
          break;
      }
    };

    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [qc, subscribeToPush]);
}