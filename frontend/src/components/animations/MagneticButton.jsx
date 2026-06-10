import { motion } from "framer-motion";

const isTouch = typeof window !== "undefined" &&
  window.matchMedia("(hover: none)").matches;

export default function MagneticButton({ children, className = "" }) {
  // On touch devices (mobile/tablet) skip the wrapper entirely —
  // saves a JS animation layer and fixes non-composited animation warning
  if (isTouch) return <>{children}</>;

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}