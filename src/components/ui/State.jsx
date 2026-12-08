import { Glass } from "@/components/ui/Glass";

// What a page shows while its numbers load, when they can't be reached, or
// when there is nothing to show yet. Never placeholder numbers.
export function Loading({ label = "Loading", rows = 3, className }) {
  return (
    <Glass className={`panel state ${className || ""}`} aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="state-lines" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <i key={i} style={{ width: `${88 - i * 17}%` }} />
        ))}
      </div>
    </Glass>
  );
}

export function Failed({ onRetry, what = "the numbers" }) {
  return (
    <Glass className="panel state">
      <p className="empty">Couldn't load {what} right now.</p>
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
