import { ChartColumn, Crosshair, Shield, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { LikeTonight } from "@/research/Panels";
import { MINUTES, MARGIN, NO_FILTERS } from "@/research/Filters";

export function MobileResearchTools({ player, statLabel, defenseRank, overviewRef, detailsRef, onTabChange, log, filters, set, groups, choices, active, onToggle, onMatch, fits, onReset }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const changed = Object.keys(NO_FILTERS).filter((key) => JSON.stringify(filters[key]) !== JSON.stringify(NO_FILTERS[key])).length + active.size;
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current.showModal();
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 721px)");
    const closeOnDesktop = () => { if (desktop.matches) { dialog.current?.close(); setOpen(false); } };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  const close = () => { dialog.current.close(); setOpen(false); };
  const jump = (tab) => {
    if (tab) onTabChange(tab);
    requestAnimationFrame(() => (tab ? detailsRef : overviewRef).current?.scrollIntoView({ block: "start", behavior: "instant" }));
  };
  const opponents = [...new Set(log.map((game) => game.opp))].sort();
  return <>
    <nav className="mobile-research-tools" aria-label="Research shortcuts">
      <button type="button" onClick={() => jump(null)}><ChartColumn size={18} /><span>Games</span></button>
      <button type="button" disabled={!player.opp} onClick={() => jump("matchup")}><Shield size={18} /><span>Defense{defenseRank ? ` #${defenseRank}` : ""}</span></button>
      <button type="button" disabled={!player.opp} onClick={() => jump("shooting")}><Crosshair size={18} /><span>Shot chart</span></button>
      <button type="button" aria-expanded={open} aria-controls="mobile-research-filter-sheet" onClick={() => setOpen(true)}><SlidersHorizontal size={18} /><span>Filters{changed ? ` (${changed})` : ""}</span></button>
    </nav>
    <dialog id="mobile-research-filter-sheet" ref={dialog} className="mobile-filter-dialog" aria-label="Research filters" onCancel={close} onClick={(event) => { if (event.target === dialog.current) close(); }}>
      {open && <div className="mobile-filter-content">
        <header className="mobile-filter-head"><div><h2>Filters</h2><small>{player.name} · {statLabel}</small></div><button type="button" className="research-action" aria-label="Close research filters" onClick={close}><X size={20} /></button></header>
        <div className="mobile-filter-scroll">
          <div className="mobile-filter-selects">
            <label>Opponent<select aria-label="Opponent" value={filters.opp} onChange={(event) => set("opp", event.target.value)}><option value="all">All opponents</option>{opponents.map((opp) => <option key={opp} value={opp}>vs {opp}{opp === player.opp ? " · Upcoming" : ""}</option>)}</select></label>
            <label>Season<select aria-label="Season" value={filters.season} onChange={(event) => set("season", event.target.value)}>{[["all", "All games"], ["reg", "Regular season"], ["pre", "Preseason"], ["post", "Postseason"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Venue<select aria-label="Venue" value={filters.where} onChange={(event) => set("where", event.target.value)}><option value="all">Home and away</option><option value="home">Home</option><option value="away">Away</option></select></label>
          </div>
          <section className="mobile-filter-range"><h3>Minutes played <span>{filters.minutes[0]}–{filters.minutes[1]}</span></h3><RangeSlider label="Filter minutes" min={MINUTES[0]} max={MINUTES[1]} value={filters.minutes} onChange={(value) => set("minutes", value)} /></section>
          <LikeTonight groups={groups} choices={choices} active={active} onToggle={onToggle} onMatch={onMatch} fits={fits} canMatch={Boolean(player.opp)} />
          <section className="mobile-filter-range"><h3>Final margin <span>{filters.margin[0]}–{filters.margin[1]}{filters.margin[1] === MARGIN[1] ? "+" : ""} points</span></h3><RangeSlider label="Filter final margin" min={MARGIN[0]} max={MARGIN[1]} value={filters.margin} onChange={(value) => set("margin", value)} /></section>
        </div>
        <footer className="mobile-filter-footer"><span><b>{fits}</b> games fit</span><button type="button" className="research-action" onClick={onReset}>Reset</button><button type="button" className="research-action mobile-filter-apply" onClick={() => { close(); jump(null); }}>Show games</button></footer>
      </div>}
    </dialog>
  </>;
}
