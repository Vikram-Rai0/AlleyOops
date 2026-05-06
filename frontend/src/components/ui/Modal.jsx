// src/components/ui/Modal.jsx
import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, subtitle, children, footer }) {
  const titleId = "modal-title";

  // ✅ Lock body scroll when open
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else      document.body.style.overflow = "";
    return  () => { document.body.style.overflow = ""; };
  }, [open]);

  // ✅ Escape key handler
  useEffect(() => {
    const fn = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: .15 }}
          // ✅ Accessibility: role, aria-modal, aria-labelledby
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
        >
          <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
          <motion.div
            className="relative bg-white rounded-xl shadow-2xl w-full max-w-md z-10 overflow-hidden"
            initial={{ opacity: 0, y: 20, scale: .97 }}
            animate={{ opacity: 1, y: 0,  scale: 1   }}
            exit={{    opacity: 0, y: 20, scale: .97 }}
            transition={{ duration: .2, ease: "easeOut" }}
          >
            {(title || subtitle) && (
              <div className="px-8 pt-8 pb-0">
                <button
                  onClick={onClose}
                  aria-label="Close modal"
                  className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X size={18} />
                </button>
                {title    && <h2 id={titleId} className="font-display font-black text-2xl uppercase tracking-wide text-gray-900">{title}</h2>}
                {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
              </div>
            )}
            <div className="px-8 py-6">{children}</div>
            {footer && <div className="px-8 pb-7 flex justify-end gap-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}