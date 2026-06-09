// src/components/animations/BlurReveal.jsx

import { motion } from "framer-motion";

export default function BlurReveal({
    children,
    delay = 0,
}) {
    return (
        <motion.div
            initial={{
                opacity: 0,
                y: 30,
                filter: "blur(3px)",
            }}
            whileInView={{
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
            }}
            viewport={{
                once: true,
                amount: 0.2,
            }}
            transition={{
                duration: 0.3,
                delay,
            }}
        >
            {children}
        </motion.div>
    );
}