import { useEffect, useState } from "react";
import { Glass } from "@/components/ui/Glass";

// True once `ms` have passed since the component appeared.
function useLate(ms) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return late;
}

// What a page shows while its numbers load, when they can't be reached, or
// when there is nothing to show yet. Never placeholder numbers.
export function Loading({ label = "Loading", rows = 3, className }) {
  const late = useLate(6000);
  return (
    <Glass className={`panel state ${className || ""}`} aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="state-lines" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <i key={i} style={{ width: `${88 - i * 17}%` }} />
        ))}
      </div>
      {late && <p className="state-late">Still loading, almost there…</p>}
    </Glass>
  );
}

export function Failed({ onRetry, what = "the numbers" }) {
  return (
    <Glass className="panel state">
      <p className="empty">Couldn't load {what} right now. It's usually back in a few seconds.</p>
      <button type="button" className="btn" onClick={onRetry}>
        Try again
      </button>
    </Glass>
  );
}

export function Empty({ children }) {
  return (
    <Glass className="panel state">
      <p className="empty">{children}</p>
    </Glass>
  );
}
