// src/components/admin/PushNotificationToggle.jsx
import { useState, useEffect, useCallback } from "react";
import { Bell, BellOff, BellRing }          from "lucide-react";
import { pushApi }                           from "../../api/index";
import toast                                 from "react-hot-toast";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw     = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const PUSH_SUPPORTED =
  "serviceWorker" in navigator &&
  "PushManager"   in window    &&
  "Notification"  in window;

// Derive initial state synchronously — no effect needed for static checks
function getInitialState() {
  if (!PUSH_SUPPORTED) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "checking";
}

export default function PushNotificationToggle() {
  const [state, setState] = useState(getInitialState);

  useEffect(() => {
    if (state !== "checking") return;

    let cancelled = false;

    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!cancelled) setState(sub ? "subscribed" : "unsubscribed");
      })
      .catch(() => { if (!cancelled) setState("unsubscribed"); });

    return () => { cancelled = true; };
  }, [state]);

  const handleEnable = useCallback(async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        toast.error("Notification permission denied.");
        return;
      }

      const { data }             = await pushApi.getVapidKey();
      const applicationServerKey = urlBase64ToUint8Array(data.data.publicKey);
      const reg                  = await navigator.serviceWorker.ready;
      const subscription         = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      await pushApi.subscribe(subscription.toJSON());
      setState("subscribed");
      toast.success("Push notifications enabled!");
    } catch (err) {
      console.error("Push subscribe error:", err);
      setState("unsubscribed");
      toast.error("Failed to enable notifications.");
    }
  }, [state]);

  const handleDisable = useCallback(async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
        await pushApi.unsubscribe(sub.endpoint);
      }
      setState("unsubscribed");
      toast.success("Push notifications disabled.");
    } catch (err) {
      console.error("Push unsubscribe error:", err);
      setState("subscribed");
      toast.error("Failed to disable notifications.");
    }
  }, [state]);

  if (state === "checking" || state === "unsupported") return null;

  if (state === "denied") {
    return (
      <button
        disabled
        title="Notifications blocked — reset in browser Settings"
        className="p-2 text-gray-500 cursor-not-allowed"
      >
        <BellOff size={20} />
      </button>
    );
  }

  if (state === "subscribed") {
    return (
      <button
        onClick={handleDisable}
        title="Push notifications ON — click to disable"
        className="p-2 text-green-500 hover:text-green-400 transition-colors"
      >
        <BellRing size={20} />
      </button>
    );
  }

  return (
    <button
      onClick={handleEnable}
      disabled={state === "busy"}
      title="Enable push notifications for new bookings"
      className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-wait"
    >
      <Bell size={20} />
    </button>
  );
}