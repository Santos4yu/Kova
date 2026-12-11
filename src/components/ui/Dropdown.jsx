// A filter button that opens a list. The picked option shows on the button;
// "Tonight" marks the option that matches tonight's game.
import { Check, ChevronDown } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";
import { Popover } from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

export function Dropdown({ label, options, value, onChange, display, active, describeTrigger, anchored = true }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const close = () => setOpen(false);
  const focusSelected = useCallback(node => {
    listRef.current = node;
    if (node) (node.querySelector('[aria-selected="true"]:not(:disabled)') || node.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
  }, []);
  const navigate = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      btnRef.current?.focus({ preventScroll: true });
      return;
    }
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(listRef.current.querySelectorAll("button:not(:disabled)"));
    const index = items.indexOf(document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 :
      (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  };
  return (
    <>
      <button ref={btnRef} type="button" className={cn("fbtn", active && "is-active", open && "is-open")} aria-label={describeTrigger && display ? `${label}, ${display}` : undefined} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === "ArrowDown" && !open) { event.preventDefault(); setOpen(true); } }}>
        <span>{display || label}</span>
        <ChevronDown size={14} strokeWidth={2} className="fbtn-chev" />
      </button>
      <Popover anchorRef={btnRef} open={open} onClose={close} label={label} width={250} height={320} anchored={anchored} className="dropdown-pop">
        <div className="pop-head">{label}</div>
        <div ref={focusSelected} id={listId} className="pop-list" role="listbox" aria-label={label} onKeyDown={navigate} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== btnRef.current) close(); }}>
          {options.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={o.value === value}
              disabled={o.disabled}
              className={cn("pop-item", o.value === value && "is-on")}
              onClick={() => {
                onChange(o.value);
                close();
                btnRef.current?.focus({ preventScroll: true });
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
