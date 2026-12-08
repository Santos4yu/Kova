import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { CountUp } from "@/components/ui/CountUp";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { partsOf, valueOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { avg, cn, one, ordinal } from "@/lib/utils";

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
export function LikeTonight({ groups, active, onToggle, onMatch, fits, delay }) {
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
        <button type="button" className="btn btn-accent" onClick={onMatch}>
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
                      {item.label}
                      {item.out && <em>Out</em>}
                      <small>{item.count}</small>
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

const DVP_NAMES = { pts: "Points", reb: "Rebounds", ast: "Assists", tpm: "3-Pointers", stl: "Steals", blk: "Blocks" };
const rankWord = (rank, teams = 30) => (rank <= teams / 2 ? `${ordinal(rank)} fewest` : `${ordinal(teams + 1 - rank)} most`);

export function Matchup({ opp, posLabel, rows, stat, delay }) {
  const picked = partsOf(stat);
  return (
    <Glass className="panel" delay={delay}>
      <PanelHead title={`${opp} vs ${posLabel}`} aside="Allowed per game" />
      {rows ? (
        <div className="rows">
          {Object.entries(DVP_NAMES).map(([key, name]) => {
            const [value, rank] = rows[key] || [0, 15];
            const tone = rank >= 21 ? "good" : rank <= 10 ? "bad" : "";
            return (
              <div className={cn("row", picked.includes(key) && "is-picked")} key={key}>
                <span className="row-k">{name}</span>
                <span className="row-v">{one(value)}</span>
                <span className={cn("row-r", tone)}>{rankWord(rank)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="empty">No matchup numbers yet.</p>
      )}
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
  return (
    <Glass className="panel o-h2h" delay={delay}>
      <PanelHead title="Head to head" aside={`vs ${opp}`} />
      {games.length ? (
        <div className="h2h">
          <div className="h2h-row h2h-top">
            <span>Game</span>
            {H2H_COLS.map(([key, label]) => (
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
                  {d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  <small>
                    {game.home ? "vs" : "@"} {opp} · {game.win ? "W" : "L"}
                  </small>
                </span>
                {H2H_COLS.map(([key]) => (
                  <span key={key} className={cn(picked.includes(key) && "is-picked")}>
                    {game[key]}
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

const L10_COLS = [
  ["min", "MIN"],
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
  ["tpm", "3PM"],
  ["stl", "STL"],
  ["blk", "BLK"],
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
              <CountUp value={avg(last.map((g) => valueOf(g, key)))} digits={1} ms={520} />
            </b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </Glass>
  );
}
