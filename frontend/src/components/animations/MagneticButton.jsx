import { motion } from "framer-motion";

const isTouch = typeof window !== "undefined" &&
  window.matchMedia("(hover: none)").matches;
export default function MagneticButton({ children, className = "" }) {
  if (isTouch) return <>{children}</>;

  return (
    <motion.div                        // ← was motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}