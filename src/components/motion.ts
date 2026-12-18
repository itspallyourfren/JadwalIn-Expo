// src/components/motion.ts - Shared Framer Motion Presets
import type { Transition, Variants } from 'framer-motion'

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 28,
}

export const springBouncy: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 18,
}

export const easeSmooth: Transition = {
  duration: 0.25,
  ease: [0.16, 1, 0.3, 1],
}

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 350, damping: 25 },
  },
  exit: { opacity: 0, scale: 0.94, y: 15, transition: { duration: 0.15 } },
}

export const drawerVariants: Variants = {
  closed: { x: '100%', transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  open: { x: '0%', transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
}

export const cardMotionVariants: Variants = {
  initial: { opacity: 0, y: 40, scale: 0.9 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 22 },
  },
  hover: {
    y: -18,
    scale: 1.05,
    rotateZ: 0,
    transition: { type: 'spring', stiffness: 450, damping: 20 },
  },
  tap: { scale: 0.97 },
}

export const buttonPressVariants: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.03 },
  tap: { scale: 0.96 },
}
