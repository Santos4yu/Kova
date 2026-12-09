// Main page navigation; every name stays visible beside its icon.
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";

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
            <span className="xtab-label">{tab.title}</span>
          </motion.button>
        );
      })}
    </motion.nav>
  );
}
