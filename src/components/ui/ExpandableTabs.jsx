// Main page navigation; every name stays visible beside its icon.
import { cn } from "@/lib/utils";

export function ExpandableTabs({ tabs, selected, onChange, className, ariaLabel = "Main" }) {
  return (
    <nav className={cn("xtabs", className)} aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const on = selected === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn("xtab", on && "is-on")}
            aria-current={on ? "page" : undefined}
            aria-label={tab.title}
          >
            {on && <span className="xtab-fill" />}
            <span className="xtab-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={1.8} />
            </span>
            <span className="xtab-label">{tab.title}</span>
          </button>
        );
      })}
    </nav>
  );
}
