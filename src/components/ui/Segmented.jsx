// A row of choices with one sliding highlight (no white pill): the highlight
// moves with the app's spring when the choice changes.
import { LayoutGroup, motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { useSpring } from "@/lib/motion";

export function Segmented({ options, value, onChange, className, size = "md", stretch = false, label }) {
  const id = useId();
  const transition = useSpring();
  return (
    <LayoutGroup id={id}>
      <div role="radiogroup" aria-label={label} className={cn("seg", `seg-${size}`, stretch && "seg-stretch", className)}>
        {options.map((option) => {
          const key = typeof option === "object" ? option.value : option;
          const text = typeof option === "object" ? option.label : option;
          const on = key === value;
          return (
            <button key={key} type="button" role="radio" aria-checked={on} className={cn("seg-btn", on && "is-on")} onClick={() => onChange(key)}>
              {on && <motion.span layoutId="seg-pill" className="seg-pill" transition={transition} />}
              <span className="seg-text">{text}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
