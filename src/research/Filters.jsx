// Filters shared by both Research charts.
import { SlidersHorizontal } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { cn } from "@/lib/utils";

export const MINUTES = [0, 48];
export const MARGIN = [0, 40];
export const NO_FILTERS = { opp: "all", season: "all", where: "all", minutes: MINUTES, rest: "any", result: "any", margin: MARGIN, similarPace: false, similarDefense: false, defenseRange: [1, 30], paceRange: [1, 30], attempts: [0, 50], usage: [0, 60] };

// One game against the filters (everything but teammates, which the
// "Games like tonight" card handles).
export function passes(g, f, target) {
  const inRange = (value, range, full) => !range || (range[0] === full[0] && range[1] === full[1]) || (Number.isFinite(value) && value >= range[0] && value <= range[1]);
  if (!inRange(g.pregame?.defenseRanks?.[target?.pos]?.[target?.stat], f.defenseRange, [1, 30])) return false;
  if (!inRange(g.pregame?.paceRank, f.paceRange, [1, 30])) return false;
  if (!inRange(g.usage, f.usage, [0, 60])) return false;
  if (!inRange(g.fga, f.attempts, [0, 50])) return false;
  if (f.similarPace && (target?.pace == null || g.pregame?.paceRank == null || Math.abs(g.pregame.paceRank - target.pace) > 5)) return false;
  const defense = g.pregame?.defenseRanks?.[target?.pos]?.[target?.stat];
  if (f.similarDefense && (target?.defense == null || defense == null || Math.abs(defense - target.defense) > 5)) return false;
  if (f.opp !== "all" && g.opp !== f.opp) return false;
  if (f.season !== "all" && g.type !== f.season) return false;
  if (f.where === "home" && !g.home) return false;
  if (f.where === "away" && g.home) return false;
  if (g.min < f.minutes[0] || g.min > f.minutes[1]) return false;
  if (f.rest !== "any" && (f.rest === 3 ? g.rest < 3 : g.rest !== f.rest)) return false;
  const m = g.margin ?? 0;
  if (f.result === "win" && m <= 0) return false;
  if (f.result === "loss" && m >= 0) return false;
  const by = Math.abs(m);
  if (by < f.margin[0] || (f.margin[1] < MARGIN[1] && by > f.margin[1])) return false;
  return true;
}

export function FilterBar({ log, filters, set, tonight, changed, onMore, moreOpen, toggleRef }) {
  const count = (test) => log.filter(test).length;
  const opps = [...new Set(log.map((g) => g.opp))].sort((a, b) => (a === tonight.opp ? -1 : b === tonight.opp ? 1 : a.localeCompare(b)));
  const seasonNames = { all: "All games", reg: "Regular season", pre: "Preseason", post: "Postseason" };
  return (
    <div className="filters">
      <Dropdown
        anchored
        label="Opponent"
        value={filters.opp}
        onChange={(v) => set("opp", v)}
        active={filters.opp !== "all"}
        display={filters.opp === "all" ? "Opponent" : `vs ${filters.opp}`}
        options={[{ value: "all", label: "All opponents", count: log.length }, ...opps.map((o) => ({ value: o, label: `vs ${o}`, tag: o === tonight.opp ? "Tonight" : null, count: count((g) => g.opp === o) }))]}
      />
      <Dropdown
        anchored
        label="Season"
        value={filters.season}
        onChange={(v) => set("season", v)}
        active={filters.season !== "all"}
        display={filters.season === "all" ? "Season" : seasonNames[filters.season]}
        options={["all", "reg", "pre", "post"].map((v) => {
          const n = v === "all" ? log.length : count((g) => g.type === v);
          return { value: v, label: seasonNames[v], count: n, disabled: v !== "all" && !n, tag: v === "reg" ? "Tonight" : null };
        })}
      />
      <Dropdown
        anchored
        label="Home / away"
        value={filters.where}
        onChange={(v) => set("where", v)}
        active={filters.where !== "all"}
        display={filters.where === "all" ? "Home / away" : filters.where === "home" ? "Home" : "Away"}
        options={[
          { value: "all", label: "All", count: log.length },
          { value: "home", label: "Home", tag: tonight.home ? "Tonight" : null, count: count((g) => g.home) },
          { value: "away", label: "Away", tag: tonight.home ? null : "Tonight", count: count((g) => !g.home) },
        ]}
      />
      <button
        ref={toggleRef}
        type="button"
        className={cn("fbtn filter-toggle", changed && "is-active")}
        aria-expanded={moreOpen}
        aria-controls="research-filter-panel"
        onClick={onMore}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filters{changed ? <b className="filter-count">{changed}</b> : null}
      </button>
    </div>
  );
}
