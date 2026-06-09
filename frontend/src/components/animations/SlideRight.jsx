import { motion } from "framer-motion";

const isMobile = () => window.innerWidth < 768;

export default function SlideRight({ children }) {
  const mobile = isMobile();
  return (
    <motion.div
      initial={{ opacity: 0, x: mobile ? 0 : 60, y: mobile ? 32 : 0 }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
    >
      {children}
    </motion.div>
  );
}