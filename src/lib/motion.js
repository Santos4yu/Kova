import { useReducedMotion } from "motion/react";

// One feel for the whole app: the spring the current site's tab bar uses.
export const spring = { type: "spring", bounce: 0, stiffness: 520, damping: 38, mass: 0.65 };
export const soft = { type: "spring", bounce: 0, stiffness: 260, damping: 32, mass: 0.8 };
export const ease = [0.2, 0.75, 0.25, 1];

export function useSpring() {
  return useReducedMotion() ? { duration: 0 } : spring;
}
