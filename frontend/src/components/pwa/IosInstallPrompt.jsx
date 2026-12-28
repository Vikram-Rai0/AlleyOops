import { useEffect, useState } from "react";
import { X } from "lucide-react";

const DISMISS_KEY = "alleyoops-ios-install-dismissed";
const DISMISS_DAYS = 7;

function isIosSafari() {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent || "";
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  return isIosDevice && !isStandalone;
}

function wasDismissedRecently() {
  const dismissedAt = Number(localStorage.getItem(DISMISS_KEY));
  if (!dismissedAt) return false;

  return Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000;
}

export default function IosInstallPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isIosSafari() && !wasDismissedRecently()) {
      const timer = window.setTimeout(() => setVisible(true), 1200);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Install AlleyOops"
      className="fixed inset-x-3 z-[300] rounded-2xl border border-white/10 bg-[#171A21] p-4 text-white shadow-2xl"
      style={{
        bottom: "max(12px, env(safe-area-inset-bottom))",
        left: "max(12px, env(safe-area-inset-left))",
        right: "max(12px, env(safe-area-inset-right))",
      }}
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install instructions"
        className="absolute right-3 top-3 rounded-full p-1 text-white/60 hover:text-white"
      >
        <X size={18} />
      </button>

      <div className="pr-8">
        <p className="text-sm font-semibold">Install AlleyOops</p>
        <p className="mt-1 text-xs leading-5 text-white/70">
          Tap{" "}
          <span className="inline-flex rounded-md bg-white/10 px-1.5 py-0.5 font-semibold text-white">
            Share
          </span>{" "}
          in Safari, then choose{" "}
          <span className="font-semibold text-white">Add to Home Screen</span>.
        </p>
      </div>
    </aside>
  );
}
