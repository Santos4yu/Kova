// A filter button that opens a list. The picked option shows on the button;
// "Tonight" marks the option that matches tonight's game.
import { Check, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { Popover } from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

export function Dropdown({ label, options, value, onChange, display, active, describeTrigger }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  return (
    <>
      <button ref={btnRef} type="button" className={cn("fbtn", active && "is-active", open && "is-open")} aria-label={describeTrigger && display ? `${label}, ${display}` : undefined} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{display || label}</span>
        <ChevronDown size={14} strokeWidth={2} className="fbtn-chev" />
      </button>
      <Popover anchorRef={btnRef} open={open} onClose={() => setOpen(false)} label={label} width={250}>
        <div className="pop-head">{label}</div>
        <div className="pop-list" role="listbox" aria-label={label}>
          {options.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              role="option"
              aria-selected={o.value === value}
              disabled={o.disabled}
              className={cn("pop-item", o.value === value && "is-on")}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <span className="pop-item-l">
                {o.label}
                {o.tag ? <em>{o.tag}</em> : null}
              </span>
              {o.count !== undefined ? <small>{o.count}</small> : null}
              <span className="pop-check">{o.value === value ? <Check size={15} strokeWidth={2.4} /> : null}</span>
            </button>
          ))}
        </div>
      </Popover>
    </>
  );
}
