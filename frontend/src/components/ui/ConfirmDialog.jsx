// src/components/ui/ConfirmDialog.jsx
// Drop-in confirmation modal. Replaces browser confirm() with a styled dialog.
// Usage: see useConfirm hook below.
import { useRef, useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", confirmClass, onConfirm, onCancel }) {
  const confirmBtnRef = useRef(null);

  // Focus confirm button when opened for keyboard accessibility
  useEffect(() => {
    if (open) setTimeout(() => confirmBtnRef.current?.focus(), 50);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start gap-4 mb-5">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={18} className="text-red-600" />
          </div>
          <div>
            <h3 className="font-display font-black uppercase text-base text-gray-900 leading-tight">
              {title}
            </h3>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            onClick={onConfirm}
            className={confirmClass || "px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────
// useConfirm hook — promise-based, works anywhere in React
// ─────────────────────────────────────────────────────────────
//
// Usage:
//
//   import { useConfirm } from "@/components/ui/ConfirmDialog";
//
//   const { confirm, ConfirmUI } = useConfirm();
//
//   const handleDelete = async () => {
//     const ok = await confirm({
//       title:        "Delete Slot",
//       message:      "Are you sure you want to delete this slot? This cannot be undone.",
//       confirmLabel: "Delete",
//     });
//     if (!ok) return;
//     deleteMut.mutate(slot.id);
//   };
//
//   return (
//     <div>
//       {ConfirmUI}
//       <button onClick={handleDelete}>Delete</button>
//     </div>
//   );
//
import { useState, useCallback } from "react";

export function useConfirm() {
  const [state, setState] = useState({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Confirm",
    confirmClass: undefined,
    resolve: null,
  });

  const confirm = useCallback(({ title, message, confirmLabel, confirmClass }) => {
    return new Promise((resolve) => {
      setState({ open: true, title, message, confirmLabel, confirmClass, resolve });
    });
  }, []);

  const handleConfirm = () => {
    state.resolve?.(true);
    setState((s) => ({ ...s, open: false }));
  };

  const handleCancel = () => {
    state.resolve?.(false);
    setState((s) => ({ ...s, open: false }));
  };

  const ConfirmUI = (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmLabel={state.confirmLabel}
      confirmClass={state.confirmClass}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { confirm, ConfirmUI };
}