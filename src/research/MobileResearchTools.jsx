import { Crosshair, Shield } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { FilterExplorer } from "@/research/FilterExplorer";
import { LikeTonight } from "@/research/Panels";

const SECTIONS = [
  { value: "stats", label: "Stat ranges" },
  { value: "game", label: "Game context" },
  { value: "matchup", label: "Similar games" },
];

export function ResearchShortcuts({ player, defenseRank, detailsRef, onTabChange }) {
  const jump = tab => {
    onTabChange(tab);
    requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ block: "start", behavior: "instant" }));
  };
  return (
    <nav className="mobile-research-tools research-shortcuts" aria-label="Research shortcuts">
      <button type="button" disabled={!player.opp} onClick={() => jump("matchup")} aria-label={`Defense${defenseRank ? ` rank ${defenseRank}` : ""}`}><Shield size={16} aria-hidden="true" /><span className="shortcut-word">Defense</span>{defenseRank ? <span className="shortcut-rank">#{defenseRank}</span> : null}</button>
      <button type="button" disabled={!player.opp} onClick={() => jump("shooting")} aria-label="Shot chart"><Crosshair size={16} aria-hidden="true" /><span className="shortcut-word">Shot chart</span></button>
    </nav>
  );
}

export function ResearchFilterPanel({ stat, line, target, pool, log, filters, set, groups, choices, active, onToggle, onMatch, canMatch, onClose, onReset, changed }) {
  const [section, setSection] = useState("stats");
  return (
    <section
      className="research-filter-panel"
      id="research-filter-panel"
      aria-label="Research filters"
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
    >
      <header className="research-filter-header">
        <Segmented label="Filter section" options={SECTIONS} value={section} onChange={setSection} size="sm" />
        <span aria-live="polite"><b>{pool.length}</b> of {log.length} games</span>
      </header>
      <div className="research-filter-body">
        {section === "stats" && <FilterExplorer stat={stat} line={line} target={target} pool={pool} log={log} filters={filters} set={set} />}
        {section === "game" && <div className="filter-quick-groups">
          {choices.filter(group => group.label !== "Matchup").map(group => (
            <section key={group.label}>
              <h3>{group.label === "Rest" ? "Days of rest" : group.label}</h3>
              <div className="fchips">{group.items.map(item => (
                <button key={item.label} type="button" className={`fchip ${item.selected ? "is-on" : ""}`} aria-pressed={item.selected} onClick={item.onClick}>{item.label}<small>{item.count}</small></button>
              ))}</div>
            </section>
          ))}
        </div>}
        {section === "matchup" && <LikeTonight groups={groups} choices={choices.filter(group => group.label === "Matchup")} active={active} onToggle={onToggle} onMatch={onMatch} fits={pool.length} canMatch={canMatch} />}
      </div>
      <footer className="research-filter-footer">
        <button type="button" className="btn" onClick={onReset} disabled={!changed}>Reset filters</button>
        <button type="button" className="btn btn-accent" onClick={onClose}>Done</button>
      </footer>
    </section>
  );
}
