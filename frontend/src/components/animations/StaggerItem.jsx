import { motion } from "framer-motion";

// Variant functions receive `custom` (the mobileIndex)
const item = {
  hidden: (mobileIndex) => ({
    opacity: 0,
    x: window.innerWidth < 768
      ? (mobileIndex % 2 === 0 ? -56 : 56)  // alternate left/right on mobile
      : 0,
    y: window.innerWidth < 768 ? 0 : 40,    // slide-up on desktop only
  }),
  show: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

export default function StaggerItem({ children, mobileIndex = 0 }) {
  return (
    <motion.div
      custom={mobileIndex}   // passed into the variant functions above
      variants={item}
    >
      {children}
    </motion.div>
  );
}