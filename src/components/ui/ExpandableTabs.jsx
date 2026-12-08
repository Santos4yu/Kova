// From the current site (components/ui/expandable-tabs.tsx): icons in a row,
// and the picked one opens to show its name. Kova uses it as its dock.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";

const spanVariants = {
  initial: { opacity: 0, scaleX: 0.86, x: -3 },
  animate: { opacity: 1, scaleX: 1, x: 0 },
  exit: { opacity: 0, scaleX: 0.9, x: -2 },
};

export function ExpandableTabs({ tabs, selected, onChange, className, ariaLabel = "Main" }) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : spring;
  return (
    <motion.nav layout={!reduceMotion} className={cn("xtabs", className)} aria-label={ariaLabel} transition={transition}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const on = selected === tab.value;
        return (
          <motion.button
            key={tab.value}
            type="button"
            layout={!reduceMotion}
            transition={transition}
            onClick={() => onChange(tab.value)}
            className={cn("xtab", on && "is-on")}
            aria-current={on ? "page" : undefined}
            aria-label={tab.title}
          >
            {on && <motion.span layoutId="xtab-fill" className="xtab-fill" transition={transition} />}
            <motion.span layout="position" className="xtab-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={1.8} />
            </motion.span>
            <AnimatePresence initial={false} mode="popLayout">
              {on && (
                <motion.span variants={spanVariants} initial="initial" animate="animate" exit="exit" transition={transition} className="xtab-label">
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </motion.nav>
  );
}
