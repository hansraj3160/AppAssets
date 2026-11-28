import { motion, type Transition } from "motion/react";
import type { ReactNode } from "react";

export const LANDING_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const LANDING_VIEWPORT = {
  once: true,
  amount: 0.14,
} as const;

export const QUICK_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}

/**
 * Compositor-only (transform + opacity) entrance reveal tuned to settle cleanly
 * without delaying access to primary content.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  immediate = false,
}: RevealProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay, ease: LANDING_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={LANDING_VIEWPORT}
      transition={{ duration: 0.48, delay, ease: LANDING_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
