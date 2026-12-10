import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { CountUp } from "@/components/ui/CountUp";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { partsOf, statByKey, valueOf } from "@/data/stats";
import * as api from "@/data/api";
import { soft } from "@/lib/motion";
import { avg, cn, ordinal } from "@/lib/utils";

export function SplitTiles({ tiles, line }) {
  return (
    <div className="tiles">
      {tiles.map((tile) => (
        <div className="tile" key={tile.label}>
          <span className="tile-k">{tile.label}</span>
          <span className={cn("tile-v", tile.games ? (tile.value > line ? "good" : "bad") : "")}>
            {tile.games ? <CountUp value={tile.value} digits={1} ms={480} /> : "–"}
          </span>
          <span className="tile-n">{tile.games} games</span>
        </div>
      ))}
    </div>
  );
}

// "Games like tonight": teammates who sat, each chip counting his games
// without them, and one tap to match tonight (venue, rest, who's out).
export function LikeTonight({ groups, active, onToggle, onMatch, fits, delay, choices = [], canMatch = true }) {
  const [open, setOpen] = useState(true);
  const reduce = useReducedMotion();
  return (
    <Glass className="panel o-like" delay={delay}>
      <div className="like-head">
        <button type="button" className="like-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span>
            <strong>Games like tonight</strong>
            <small>{active.size ? `${fits} games fit` : "Tap filters, or match tonight"}</small>
          </span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={soft} className="like-chev">
            <ChevronDown size={16} />
          </motion.span>
        </button>
        <button type="button" className="btn btn-accent" disabled={!canMatch} onClick={onMatch}>
          Match tonight
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="like-body"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={soft}
          >
            {groups.map((group) => (
              <div className="fgroup" key={group.label}>
                <div className="fgroup-l">{group.label}</div>
                <div className="fchips">
                  {group.items.map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      className={cn("fchip", active.has(item.key) && "is-on", item.tonight && "is-tonight")}
                      onClick={() => onToggle(item.key)}
                      aria-pressed={active.has(item.key)}
                    >
                      <span className="filter-check" aria-hidden="true">{active.has(item.key) && <Check size={12} strokeWidth={3} />}</span>{item.label}
                      {item.out && <em>Out</em>}
                      <small>{item.count}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {choices.map((group) => (
              <div className="fgroup" key={group.label}>
                <div className="fgroup-l">{group.label}</div>
                <div className="fchips">
                  {group.items.map((item) => (
                    <button key={item.label} type="button" className={cn("fchip", item.selected && "is-on")} title={item.title} disabled={item.disabled} aria-pressed={item.selected} onClick={item.onClick}>
                      <span className="filter-check" aria-hidden="true">{item.selected && <Check size={12} strokeWidth={3} />}</span>{item.label}<small>{item.disabled ? "Unavailable" : item.count}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </Glass>
  );
}

const H2H_COLS = [
  ["min", "MIN"],
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
  ["tpm", "3PM"],
];

export function HeadToHead({ opp, games, stat, delay }) {
  const picked = partsOf(stat);
  const baseColumns = H2H_COLS.filter(([key]) => key !== "min");
  const columns = baseColumns.some(([key]) => key === stat) ? baseColumns : [...baseColumns, [stat, statByKey(stat).short]];
  return (
    <Glass className="panel o-h2h" delay={delay}>
      <PanelHead title="Head to head" aside={<>vs <b className="summary-opponent">{opp}</b> · Last {games.length} {games.length === 1 ? "meeting" : "meetings"}</>} />
      {games.length ? (
        <div className="h2h" style={{ "--h2h-columns": columns.length }}>
          <div className="h2h-row h2h-top">
            <span>Game</span>
            {columns.map(([key, label]) => (
              <span key={key} className={cn(picked.includes(key) && "is-picked")}>
                {label}
              </span>
            ))}
          </div>
          {games.map((game) => {
            const d = new Date(`${game.date}T12:00:00`);
            return (
              <div className="h2h-row" key={game.date}>
                <span className="h2h-game">
                  {d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })}
                  <small>
                    {game.home ? "vs" : "@"} {opp} · <b className={game.win ? "good" : "bad"}>{game.win ? "W" : "L"}</b>{game.score ? ` ${game.score[0]}–${game.score[1]}` : ""}
                  </small>
                </span>
                {columns.map(([key, label]) => (
                  <span key={key} data-label={label} className={cn((picked.includes(key) || key === stat) && "is-picked")}>
                    {valueOf(game, key)}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="empty">No games against {opp} this season.</p>
      )}
    </Glass>
  );
}

export function MatchupSummary({ player, games, stat }) {
  const request = api.useStarters(player.opp);
  const position = { G: "guards", F: "forwards", C: "centers" }[player.pos] || "players";
  const starters = api.startersVs(player.opp, player.pos).filter((row) => row.started !== false && row.name !== player.name).slice(0, 4);
  const stats = [...new Set(["pts", "ast", "tpm", "reb", "pra", "stl", stat])];
  const defense = api.defenseSummary(player, stats);
  return (
    <Glass className="panel matchup-summary o-h2h">
      <HeadToHead opp={player.opp} games={games.filter((game) => game.opp === player.opp).slice(0, 3)} stat={stat} />
      <div className="summary-section">
        <h3>Last {starters.length || 4} starting {position} vs <b className="summary-opponent">{player.opp}</b> · {statByKey(stat).label}</h3>
        {request.status === "loading" ? <p className="empty">Loading starters…</p> : request.status === "error" ? <button className="btn" onClick={request.retry}>Try starters again</button> : !starters.length ? <p className="empty">No recorded starters at this position.</p> : (
          <div className="summary-starters">{starters.map((row) => <div className="summary-cell" key={`${row.date}-${row.name}`}><b>{valueOf(row, stat)}</b><span>{row.name} · {row.team}</span></div>)}</div>
        )}
      </div>
      <LastTen games={games} stat={stat} />
      <div className="summary-section">
        <h3>What <b className="summary-opponent">{player.opp}</b> allows to {defense.every(row => row.starters) ? `starting ${api.positionLabel(api.defensePosition(player, stats[0]))}s` : position}</h3>
        <div className="summary-defense">{defense.map((row) => (
          <div key={row.stat} className={cn("summary-cell", partsOf(stat).includes(row.stat) || row.stat === stat ? "is-selected" : "")}>
            <b>{row.value == null ? "—" : row.value.toFixed(1)}</b><span>{statByKey(row.stat).label}</span>
            <small className={row.rank == null ? "" : row.rank <= 10 ? "rank-soft" : row.rank > row.teams - 10 ? "rank-tough" : "rank-even"}>{row.rank == null ? "Unavailable" : `${ordinal(row.rank)} of ${row.teams}`}</small>
          </div>
        ))}</div>
        <p className="summary-rank-label">Rank 1 allows the most. <span className="rank-soft">Green = soft</span> · <span className="rank-even">Amber = average</span> · <span className="rank-tough">Red = tough</span></p>
      </div>
    </Glass>
  );
}

const L10_COLS = [
  ["min", "MIN"],
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
  ["tpm", "3PM"],
  ["stl", "STL"],
  ["blk", "BLK"],
  ["fga", "FGA"],
  ["fta", "FTA"],
];

export function LastTen({ games, stat, delay }) {
  const picked = partsOf(stat);
  const last = games.slice(0, 10);
  return (
    <Glass className="panel o-l10" delay={delay}>
      <PanelHead title="Last 10 games" aside="Averages" />
      <div className="l10">
        {L10_COLS.map(([key, label]) => (
          <div key={key} className={cn(picked.includes(key) && "is-picked")}>
            <b>
              {last.some((game) => game[key] != null) ? <CountUp value={avg(last.filter((game) => game[key] != null).map((g) => valueOf(g, key)))} digits={1} ms={520} /> : "—"}
            </b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </Glass>
  );
}
