// The account button's panel. For now it holds the color choice (four
// palettes); sign-in joins it when accounts are connected.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const PALETTES = [
  { value: "graphite", label: "Graphite", swatch: "linear-gradient(135deg, #8e8e93, #1c1c1e)" },
  { value: "ocean", label: "Ocean", swatch: "linear-gradient(135deg, #14b8b6, #163f8f)" },
  { value: "dusk", label: "Dusk", swatch: "linear-gradient(135deg, #7b4dff, #f0588c)" },
  { value: "ember", label: "Ember", swatch: "linear-gradient(135deg, #ff8a3d, #a82a6c)" },
];

export function AccountMenu({ palette, onPalette }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const away = (e) => rootRef.current && !rootRef.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className="account" ref={rootRef}>
      <button type="button" className="icon-btn" aria-label="Account" aria-expanded={open} onClick={() => setOpen(!open)}>
        <UserRound size={17} strokeWidth={1.8} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="account-pop glass-float"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: reduce ? 0 : 0.16, ease }}
          >
            <div className="account-l">Colors</div>
            <div className="swatches" role="radiogroup" aria-label="Colors">
              {PALETTES.map((p) => (
                <button key={p.value} type="button" role="radio" aria-checked={palette === p.value} className={cn("swatch", palette === p.value && "is-on")} onClick={() => onPalette(p.value)}>
                  <span className="swatch-dot" style={{ background: p.swatch }}>
                    {palette === p.value && <Check size={14} strokeWidth={2.6} />}
                  </span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
