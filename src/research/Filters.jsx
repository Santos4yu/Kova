// The filter row over the chart: opponent, season and home/away lists, and
// a panel with more filters (minutes, days of rest, how the game ended).
import { SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { Dropdown } from "@/components/ui/Dropdown";
import { Popover } from "@/components/ui/Popover";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/lib/utils";

export const MINUTES = [0, 48];
export const MARGIN = [0, 40];
export const NO_FILTERS = { opp: "all", season: "all", where: "all", minutes: MINUTES, rest: "any", result: "any", margin: MARGIN, similarPace: false, similarDefense: false, defenseRange: [1, 30], paceRange: [1, 30], attempts: [0, 50], usage: [0, 60] };

export const REST_OPTIONS = [
  { value: "any", label: "Any" },
  { value: 0, label: "Back-to-back" },
  { value: 1, label: "1 day" },
  { value: 2, label: "2 days" },
  { value: 3, label: "3+ days" },
];
export const RESULT_OPTIONS = [
  { value: "any", label: "Win or loss" },
  { value: "win", label: "Wins" },
  { value: "loss", label: "Losses" },
];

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

const restLabel = (n) => (n === 0 ? "back-to-back" : n === 1 ? "1 day" : `${n} days`);

function Chips({ options, value, onChange, tonight }) {
  return (
    <div className="fchips">
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={cn("fchip", value === o.value && "is-on", tonight === o.value && "is-tonight")} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FilterBar({ log, filters, set, tonight, fits, onReset, onMore, moreOpen }) {
  const [more, setMore] = useState(false);
  const moreRef = useRef(null);
  const count = (test) => log.filter(test).length;
  const opps = [...new Set(log.map((g) => g.opp))].sort((a, b) => (a === tonight.opp ? -1 : b === tonight.opp ? 1 : a.localeCompare(b)));
  const off = (range, full) => range[0] !== full[0] || range[1] !== full[1];
  const extra = Object.keys(NO_FILTERS).filter(key => !["opp", "season", "where"].includes(key) && JSON.stringify(filters[key]) !== JSON.stringify(NO_FILTERS[key])).length;
  const marginText = `${filters.margin[0]}–${filters.margin[1]}${filters.margin[1] === MARGIN[1] ? "+" : ""} pts`;
  const seasonNames = { all: "All games", reg: "Regular season", pre: "Preseason", post: "Postseason" };
  const tonightRest = Math.min(tonight.rest, 3);
  return (
    <div className="filters">
      <Dropdown
        label="Opponent"
        value={filters.opp}
        onChange={(v) => set("opp", v)}
        active={filters.opp !== "all"}
        display={filters.opp === "all" ? "Opponent" : `vs ${filters.opp}`}
        options={[{ value: "all", label: "All opponents", count: log.length }, ...opps.map((o) => ({ value: o, label: `vs ${o}`, tag: o === tonight.opp ? "Tonight" : null, count: count((g) => g.opp === o) }))]}
      />
      <Dropdown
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
      <button ref={moreRef} type="button" className={cn("fbtn fbtn-icon", extra && "is-active", more && "is-open")} aria-label="More filters" aria-expanded={onMore ? moreOpen : more} onClick={() => onMore ? onMore() : setMore(!more)}>
        <SlidersHorizontal size={15} strokeWidth={2} />
        {extra ? <b className="fbtn-count">{extra}</b> : null}
      </button>
      <Popover anchorRef={moreRef} open={more} onClose={() => setMore(false)} label="More filters" width={340}>
        <div className="more">
          <div className="more-row">
            <div className="more-l">
              Minutes played <span>{filters.minutes[0]}–{filters.minutes[1]} min</span>
            </div>
            <RangeSlider label="Minutes" min={MINUTES[0]} max={MINUTES[1]} value={filters.minutes} onChange={(v) => set("minutes", v)} />
          </div>
          <div className="more-row">
            <div className="more-l">
              Days of rest <span>Tonight: {restLabel(tonight.rest)}</span>
            </div>
            <Chips options={REST_OPTIONS} value={filters.rest} onChange={(v) => set("rest", v)} tonight={tonightRest} />
          </div>
          <div className="more-row">
            <div className="more-l">
              Final margin <span>{filters.result === "win" ? "Won" : filters.result === "loss" ? "Lost" : "Won or lost"} by {marginText}</span>
            </div>
            <Segmented label="Result" size="sm" stretch options={RESULT_OPTIONS} value={filters.result} onChange={(v) => set("result", v)} className="more-seg" />
            <RangeSlider label="Margin" min={MARGIN[0]} max={MARGIN[1]} value={filters.margin} onChange={(v) => set("margin", v)} />
          </div>
          <div className="more-foot">
            <span>
              <b>{fits}</b> games fit
            </span>
            <button type="button" className="btn" onClick={onReset}>
              Reset
            </button>
            <button type="button" className="btn btn-accent" onClick={() => setMore(false)}>
              Done
            </button>
          </div>
        </div>
      </Popover>
    </div>
  );
}
