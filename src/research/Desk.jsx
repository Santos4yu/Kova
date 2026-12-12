// Research on a laptop or desktop (1024px and wider): the pieces only that
// layout uses. Phones keep their own components; nothing here renders there.
import { Activity, CalendarDays, ChevronDown, Crosshair, HeartPulse, Shield, SlidersHorizontal, Trophy, UserMinus, Users } from "lucide-react";
import { useRef, useState } from "react";
import { Popover } from "@/components/ui/Popover";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { NBA_STATS, statByKey, valueOf } from "@/data/stats";
import { avg, cn } from "@/lib/utils";

// ---------- Stat tabs: one row, the PrizePicks line under each ----------
const PERIODS = [
  { value: "game", label: "Game", keys: NBA_STATS.filter((s) => !s.period).map((s) => s.key) },
  { value: "1h", label: "1H", keys: ["h1pts", "h1pra"] },
  { value: "1q", label: "1Q", keys: ["q1pts", "q1reb", "q1ast"] },
];
const periodOf = (key) => PERIODS.find((p) => p.keys.includes(key))?.value || "game";
const SHORT = { h1pts: "PTS", h1pra: "PRA", q1pts: "PTS", q1reb: "REB", q1ast: "AST" };

export function DeskStatTabs({ player, value, onChange }) {
  const [period, setPeriod] = useState(() => periodOf(value));
  const keys = PERIODS.find((p) => p.value === period).keys;
  const pickPeriod = (next) => {
    setPeriod(next);
    const first = PERIODS.find((p) => p.value === next).keys[0];
    if (periodOf(value) !== next) onChange(first);
  };
  return (
    <div className="dk-stats">
      <div className="dk-stat-row" role="tablist" aria-label="Stat">
        {keys.map((key) => {
          const stat = statByKey(key);
          const line = api.prizepicks(player.id, key)?.standard;
          return (
            <button key={key} type="button" role="tab" aria-selected={key === value} title={stat.label} className={cn("dk-stat", key === value && "is-on")} onClick={() => onChange(key)}>
              <b>{SHORT[key] || stat.short}</b>
              <small>{line ?? " "}</small>
            </button>
          );
        })}
      </div>
      <div className="dk-periods" role="group" aria-label="Period">
        {PERIODS.map((p) => (
          <button key={p.value} type="button" aria-pressed={p.value === period} className={cn(p.value === period && "is-on")} onClick={() => pickPeriod(p.value)}>{p.label}</button>
        ))}
      </div>
    </div>
  );
}

// ---------- "Without players": teammates out, toggled ----------
export function WithoutPlayers({ groups, active, onToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const items = groups[0]?.items || [];
  const on = items.filter((i) => active.has(i.key)).length;
  return (
    <>
      <button ref={ref} type="button" className={cn("fbtn", on && "is-active", open && "is-open")} aria-expanded={open} disabled={!items.length} onClick={() => setOpen(!open)}>
        <UserMinus size={14} aria-hidden="true" />
        <span>Without players</span>
        {on ? <b className="filter-count">{on}</b> : <ChevronDown size={14} className="fbtn-chev" />}
      </button>
      <Popover anchorRef={ref} open={open} onClose={() => setOpen(false)} label="Without players" width={280} height={360} anchored className="dropdown-pop">
        <div className="pop-head">Games he played without</div>
        <div className="pop-list">
          {items.map((item) => (
            <button key={item.key} type="button" className={cn("pop-item", active.has(item.key) && "is-on")} aria-pressed={active.has(item.key)} onClick={() => onToggle(item.key)}>
              <span className="pop-item-l">{item.key}{item.tonight ? <em>Out tonight</em> : null}</span>
              <small>{item.count}</small>
            </button>
          ))}
        </div>
      </Popover>
    </>
  );
}

// ---------- Supporting stats: small bar charts over the same games ----------
const SUPPORT = [
  { key: "min", label: "Minutes", digits: 1 },
  { key: "usage", label: "Usage %", digits: 1 },
  { key: "fga", label: "FG attempts", digits: 0 },
  { key: "tpa", label: "3P attempts", digits: 0 },
  { key: "fta", label: "FT attempts", digits: 0 },
];

export function SupportingStats({ shown, label, league }) {
  const games = [...shown].reverse();
  const metrics = SUPPORT.filter((m) => games.some((g) => Number.isFinite(g[m.key])));
  const [picked, setPicked] = useState("min");
  const metric = metrics.find((m) => m.key === picked) || metrics[0];
  return (
    <section className="dk-card dk-support" aria-label="Supporting stats">
      <header className="dk-card-head">
        <h2>Supporting stats</h2>
        <span>{label[0].toUpperCase() + label.slice(1)} · {games.length} {games.length === 1 ? "game" : "games"}</span>
      </header>
      {metric ? (
        <>
          <div className="dk-support-tabs" role="tablist" aria-label="Supporting stat">
            {metrics.map((m) => {
              const values = games.map((g) => g[m.key]).filter(Number.isFinite);
              return (
                <button key={m.key} type="button" role="tab" aria-selected={m.key === metric.key} className={cn(m.key === metric.key && "is-on")} onClick={() => setPicked(m.key)}>
                  <span>{m.label}</span>
                  <b>{values.length ? avg(values).toFixed(1) : "—"}<small> avg</small></b>
                </button>
              );
            })}
          </div>
          <SmallBars games={games} metric={metric} league={league} />
        </>
      ) : <p className="empty">No supporting stats recorded for these games.</p>}
    </section>
  );
}

function SmallBars({ games, metric, league }) {
  const values = games.map((g) => g[metric.key]).filter(Number.isFinite);
  const top = Math.max(metric.key === "min" ? 48 : 1, ...values);
  return (
    <ol className="dk-bars" style={{ "--n": Math.max(games.length, 1) }}>
      {games.map((g) => {
        const v = Number.isFinite(g[metric.key]) ? Number(g[metric.key].toFixed(metric.digits)) : null;
        return (
          <li key={g.id || g.date} aria-label={`${g.date} ${g.opp}: ${v ?? "not recorded"}`}>
            <div className="dk-bar-plot"><div className="dk-bar" style={{ height: v == null ? 0 : `${(v / top) * 100}%` }}><span>{v ?? "—"}</span></div></div>
            <div className="dk-bar-axis"><TeamLogo abbr={g.opp} league={league} size={14} /><small>{g.date.slice(5).replace("-", "/")}</small></div>
          </li>
        );
      })}
    </ol>
  );
}

// ---------- Game log: the last 15 games that pass the filters ----------
const LOG_COLS = [
  ["min", "Min"], ["pts", "Pts"], ["reb", "Reb"], ["oreb", "OReb"], ["dreb", "DReb"], ["ast", "Ast"],
  ["pa", "PA"], ["pr", "PR"], ["ra", "RA"], ["pra", "PRA"], ["tpm", "3PM"], ["stl", "Stl"], ["blk", "Blk"], ["tov", "TO"],
];

export function GameLog({ games, stat, line, league }) {
  const list = games.slice(0, 15);
  const info = statByKey(stat);
  const extra = !LOG_COLS.some(([k]) => k === stat);
  const cell = (g, key) => {
    if (key === "min") return Number.isFinite(g.min) ? Math.round(g.min) : "—";
    if (["oreb", "dreb"].includes(key)) return Number.isFinite(g[key]) ? g[key] : "—";
    const v = valueOf(g, key);
    return Number.isFinite(v) ? Number(v.toFixed(1)) : "—";
  };
  return (
    <section className="dk-card dk-log" aria-label="Game log">
      <header className="dk-card-head">
        <h2><CalendarDays size={15} aria-hidden="true" /> Game log · last {list.length}</h2>
        <span>Highlighted: {info.short} over {line}</span>
      </header>
      {list.length ? (
        <div className="dk-log-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Opp</th>
                <th scope="col">Result</th>
                {extra && <th scope="col" className="is-stat">{info.short}</th>}
                {LOG_COLS.map(([key, label]) => <th key={key} scope="col" className={key === stat ? "is-stat" : undefined}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {list.map((g) => {
                const v = valueOf(g, stat);
                const hit = Number.isFinite(g[stat]) || !info.research ? v > line : null;
                const statCell = <td className={cn("is-stat", hit === true && "is-hit", hit === false && "is-miss")}>{Number.isFinite(v) ? Number(v.toFixed(1)) : "—"}</td>;
                return (
                  <tr key={g.id || g.date}>
                    <td>{g.date.slice(5).replace("-", "/")}</td>
                    <td className="dk-log-opp">{g.home ? "vs" : "@"} <TeamLogo abbr={g.opp} league={league} size={14} /> {g.opp}</td>
                    <td className={g.win ? "is-w" : "is-l"}>{g.win ? "W" : "L"}{g.score ? ` ${g.score[0]}-${g.score[1]}` : ""}</td>
                    {extra && statCell}
                    {LOG_COLS.map(([key]) => key === stat ? <td key={key} className={cn("is-stat", hit === true && "is-hit", hit === false && "is-miss")}>{cell(g, key)}</td> : <td key={key}>{cell(g, key)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="empty">No games match these filters.</p>}
    </section>
  );
}

// ---------- Right column: tile grid ----------
export const SIDE_TILES = [
  { value: "matchup", label: "Matchup", icon: Trophy },
  { value: "shooting", label: "Shooting", icon: Crosshair },
  { value: "defense", label: "Defense", icon: Shield },
  { value: "similar", label: "Similar", icon: Users },
  { value: "injuries", label: "Injuries", icon: HeartPulse },
  { value: "odds", label: "Odds", icon: Activity },
];

export function SideTiles({ value, onChange, hidden = [] }) {
  return (
    <div className="dk-tiles" role="tablist" aria-label="Matchup research">
      {SIDE_TILES.filter((t) => !hidden.includes(t.value)).map(({ value: v, label, icon: Icon }) => (
        <button key={v} type="button" role="tab" aria-selected={v === value} className={cn("dk-tile", v === value && "is-on")} onClick={() => onChange(v)}>
          <Icon size={17} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const signed = (v) => (v === 0 ? "PK" : `${v > 0 ? "+" : ""}${fmt.format(v)}`);
export const gameFor = (player) => api.games().find((g) => g.startsAt === player.startsAt && [g.away.team, g.home.team].includes(player.team));

// ESPN's win projection as a two-color ring, each team's record, and the
// DraftKings spread with its price.
export function GameOutlook({ player }) {
  const game = gameFor(player);
  if (!game) return null;
  const pr = game.espnPredictor;
  const ok = [pr?.away, pr?.home].every((v) => Number.isFinite(v) && v >= 0 && v <= 100);
  const spread = game.draftKingsSpread;
  const r = 38;
  const c = 2 * Math.PI * r;
  const awayLen = ok ? (pr.away / (pr.away + pr.home)) * c : 0;
  const side = (s) => (
    <div className={`dk-outlook-team is-${s}`}>
      <TeamLogo abbr={game[s].team} league={player.league} size={26} />
      <b>{game[s].team}</b>
      <small>{game[s].record || ""}{game[s].record ? " · " : ""}{s === "home" ? "Home" : "Away"}</small>
      {ok ? <strong>{fmt.format(pr[s])}%</strong> : null}
    </div>
  );
  return (
    <section className="dk-card dk-outlook" aria-label="Game outlook">
      <header className="dk-card-head"><h2>Game outlook</h2><span>ESPN win projection</span></header>
      <div className="dk-outlook-ring">
        {side("away")}
        {ok ? (
          <svg viewBox="0 0 100 100" aria-label={`${game.away.team} ${fmt.format(pr.away)}%, ${game.home.team} ${fmt.format(pr.home)}%`} role="img">
            <circle cx="50" cy="50" r={r} className="ring-home" strokeDasharray={`${c} ${c}`} />
            <circle cx="50" cy="50" r={r} className="ring-away" strokeDasharray={`${awayLen} ${c}`} transform="rotate(-90 50 50)" />
            <text x="50" y="54" textAnchor="middle">Win %</text>
          </svg>
        ) : <p className="market-unavailable">ESPN has no projection for this game.</p>}
        {side("home")}
      </div>
      <div className="dk-outlook-spread">
        <span className="dk-k">DraftKings spread</span>
        {spread ? ["away", "home"].map((s) => (
          <span key={s} className="dk-spread-cell">
            <TeamLogo abbr={game[s].team} league={player.league} size={14} />
            <b>{Number.isFinite(spread[s]?.line) ? signed(spread[s].line) : "—"}</b>
            {Number.isFinite(spread[s]?.price) ? <small>{signed(spread[s].price)}</small> : null}
          </span>
        )) : <span className="market-unavailable">Not posted</span>}
      </div>
    </section>
  );
}

// ESPN's listed prices for the game: moneyline with the no-vig chance,
// spread and total.
export function GameOdds({ player }) {
  const game = gameFor(player);
  if (!game) return <section className="dk-card"><p className="empty">No game odds yet.</p></section>;
  const spread = game.draftKingsSpread;
  return (
    <section className="dk-card dk-odds" aria-label="Game odds">
      <header className="dk-card-head"><h2>Game odds</h2><span>ESPN listed prices</span></header>
      <table>
        <thead><tr><th scope="col">Team</th><th scope="col">ML</th><th scope="col">Chance</th><th scope="col">Spread</th></tr></thead>
        <tbody>
          {["away", "home"].map((s) => (
            <tr key={s}>
              <th scope="row"><TeamLogo abbr={game[s].team} league={player.league} size={16} /> {game[s].team}</th>
              <td>{Number.isFinite(game[s].price) ? signed(game[s].price) : "—"}</td>
              <td>{Number.isFinite(game[s].chance) ? `${fmt.format(game[s].chance > 1 ? game[s].chance : game[s].chance * 100)}%` : "—"}</td>
              <td>{Number.isFinite(spread?.[s]?.line) ? <>{signed(spread[s].line)}{Number.isFinite(spread[s].price) ? <small> {signed(spread[s].price)}</small> : null}</> : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="dk-odds-total"><span className="dk-k">Total</span> <b>{Number.isFinite(game.total) ? fmt.format(game.total) : game.total?.line ?? "—"}</b></p>
    </section>
  );
}

export function FiltersButton({ toggleRef, open, changed, onClick }) {
  return (
    <button ref={toggleRef} type="button" className={cn("fbtn", changed && "is-active")} aria-expanded={open} aria-controls="research-filter-panel" onClick={onClick}>
      <SlidersHorizontal size={14} aria-hidden="true" />
      Filters{changed ? <b className="filter-count">{changed}</b> : null}
    </button>
  );
}
