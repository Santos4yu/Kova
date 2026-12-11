// A glass panel that opens from a button. It lives on <body> so it can blur
// whatever is behind it and isn't clipped by the card it opens from. On a
// computer it hangs under its button; on a phone it rises as a sheet above
// the dock.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const phone = () => typeof matchMedia === "function" && matchMedia("(max-width: 720px)").matches;

export function Popover({ anchorRef, open, onClose, className, width = 280, children, label, placement = "below", height = 400, anchored = false }) {
  const popRef = useRef(null);
  const [place, setPlace] = useState(null);
  const reduce = useReducedMotion();

  const measure = useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (phone() && !anchored) return setPlace({ sheet: true });
    const w = Math.min(width, innerWidth - 24);
    if (placement === "side") {
      // Beside the anchor (right if it fits, else left), its top level with
      // the anchor's but kept on screen.
      const right = rect.right + 10;
      const left = right + w <= innerWidth - 12 ? right : Math.max(12, rect.left - w - 10);
      const top = Math.max(76, Math.min(rect.top, innerHeight - height - 12));
      return setPlace({ top, left, width: w });
    }
    const left = Math.max(12, Math.min(rect.left, innerWidth - w - 12));
    if (anchored) {
      const below = innerHeight - rect.bottom - 20;
      const above = rect.top - 20;
      const flip = below < Math.min(240, height) && above > below;
      setPlace({ left, width: w, maxHeight: Math.min(height, Math.max(0, flip ? above : below)),
        ...(flip ? { bottom: innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }) });
      return;
    }
    setPlace({ top: rect.bottom + 8, left, width: w });
  }, [anchorRef, width, placement, height, anchored]);

  useLayoutEffect(() => {
    if (open) measure();
  }, [open, measure]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => {
      if (popRef.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return;
      onClose();
    };
    const esc = (e) => e.key === "Escape" && onClose();
    const move = event => { if ((anchored || !phone()) && !popRef.current?.contains(event.target)) onClose(); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", move, { passive: true, capture: true });
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", move, true);
    };
  }, [open, onClose, measure, anchorRef]);

  const sheet = place?.sheet;
  return createPortal(
    <AnimatePresence>
      {open && sheet && <motion.div key="scrim" className="pop-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />}
      {open && place && (
        <motion.div
          key="pop"
          ref={popRef}
          role="dialog"
          aria-label={label}
          className={cn("pop glass-float", sheet && "pop-sheet", className)}
          style={sheet ? undefined : { top: place.top, bottom: place.bottom, left: place.left, width: place.width, maxHeight: place.maxHeight }}
          initial={reduce ? { opacity: 0 } : sheet ? { opacity: 0, y: 24 } : { opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : sheet ? { opacity: 0, y: 24 } : { opacity: 0, y: -4, scale: 0.99 }}
          transition={{ duration: reduce ? 0 : sheet ? 0.24 : 0.16, ease }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
