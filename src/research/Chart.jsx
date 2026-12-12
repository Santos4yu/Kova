import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { GameCard } from "@/research/GameCard";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { barParts, POTENTIALS, statByKey, valueOf } from "@/data/stats";
import { cn } from "@/lib/utils";

// The chart keeps one height whatever the window: the tallest bar (or
// chance bar, or 1.3x the line) always reaches the top, and the others scale
// under it. Only the bars' width and spacing follow the number of games:
// a short window (L5, H2H, a tight filter) gets wide, close bars; long ones
// get thin bars. 22px stays free above the tallest bar for its number.
const PHONE = typeof matchMedia === "function" && matchMedia("(max-width: 720px)").matches;
const SEGMENT_LABEL = 26; // a part this tall shows its number over its name
const SEGMENT_INLINE = 14; // shorter, but this tall: number and name on one line
const sizeFor = (n) => (n <= 6 ? { gap: 12, bar: 230, wide: true } : n <= 10 ? { gap: 8, bar: 72 } : n <= 15 ? { gap: 6, bar: 48 } : { gap: 3, bar: 36 });

// Recent games as bars, oldest on the left: green over the line, red under.
// A combo shows each of its stats inside the bar (and rebounds their
// offensive / defensive split). For rebounds and assists a shaded bar
// behind shows the chances tracking counted (rebound chances, potential
// assists). The area over the line is washed green and under it red;
// tonight's game waits at the end as a dashed slot. Bars grow in when the
// page opens and glide when the stat, window or line changes.
export function TrendChart({ games, stat, line, tonight, league = "NBA", player, height }) {
  const [tall, setTall] = useState(() => matchMedia("(min-height: 950px)").matches);
  useEffect(() => {
    const media = matchMedia("(min-height: 950px)");
    const update = () => setTall(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [phone, setPhone] = useState(PHONE);
  useEffect(() => {
    const media = matchMedia("(max-width:720px)");
    const update = () => setPhone(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const HEIGHT = height || (phone ? 194 : tall ? 276 : 204);
  const PLOT = HEIGHT - 22;
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState(null);
  const anchor = useRef(null);
  const pick = (game, el) => {
    if (picked === game.date) return setPicked(null);
    anchor.current = el;
    setPicked(game.date);
  };
  const list = games.slice().reverse();
  const parts = barParts(stat).filter((p) => list.some((g) => g[p.key] !== undefined));
  // Rebound chances / potential assists only where a game has them.
  const pot = POTENTIALS[stat] && list.some((g) => g[POTENTIALS[stat].key] != null) ? POTENTIALS[stat] : null;
  const values = list.map((g) => valueOf(g, stat));
  const ghosts = pot ? list.map((g) => g[pot.key] ?? null) : [];
  const top = Math.max(line * 1.3, ...values, ...ghosts.filter((x) => x != null), 1);
  const size = sizeFor(list.length);
  const scale = (v) => (v / top) * PLOT;
  const lineY = scale(line);
  const dense = list.length > 12;
  const t = reduce ? { duration: 0 } : { duration: .18, ease: "easeOut" };
  const cols = list.length + (tonight ? 1 : 0);
  const shownGhosts = ghosts.filter((x) => x != null);
  const ghostAvg = shownGhosts.length ? shownGhosts.reduce((a, b) => a + b, 0) / shownGhosts.length : null;
  const valueAvg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  return (
    <div className={cn("chart", dense && "is-dense", size.wide && "is-wide", pot && "has-ghost")} style={{ "--cols": Math.max(cols, 1), "--gap": `${size.gap}px`, "--barmax": `${size.bar}px` }}>
      <div className="chart-bars" style={{ height: HEIGHT }}>
        <motion.div className="chart-wash chart-wash-over" initial={false} animate={{ height: HEIGHT - lineY }} transition={t} aria-hidden="true" />
        <motion.div className="chart-wash chart-wash-under" initial={false} animate={{ height: lineY }} transition={t} aria-hidden="true" />
        {list.map((game, i) => {
          const v = values[i];
          const hit = v > line;
          const h = Math.max(scale(v), 3);
          const ghost = ghosts[i];
          const gh = ghost != null ? scale(ghost) : 0;
          const delay = 0;
          return (
            <button
              type="button"
              className={cn("bar-col", picked === game.date && "is-picked")}
              key={game.date}
              aria-label={`${game.date}: ${v} ${statByKey(stat).short}, see the game`}
              aria-expanded={picked === game.date}
              onClick={(e) => pick(game, e.currentTarget)}
            >
              {ghost != null && (
                <motion.div className="ghost" initial={reduce ? false : { height: 0 }} animate={{ height: gh }} transition={{ ...t, delay }}>
                  {!dense && gh - h >= 30 ? <span className="ghost-val">{ghost}</span> : null}
                </motion.div>
              )}
              <span className={cn("bar-val", ghost != null && (hit ? "good" : "bad"))}>{v}</span>
              <motion.div className={cn("bar", hit ? "is-hit" : "is-miss")} initial={reduce ? false : { height: 0 }} animate={{ height: h }} transition={{ ...t, delay }}>
                {parts.length > 1 &&
                  parts
                    .slice()
                    .reverse()
                    .map((part, j) => {
                      const pv = game[part.key] ?? 0;
                      const index = parts.length - 1 - j;
                      const ph = scale(pv);
                      const room = dense || pv <= 0 ? "" : ph >= SEGMENT_LABEL ? "two" : ph >= SEGMENT_INLINE ? "one" : "";
                      return (
                        <span key={part.key} className={cn("seg-part", `seg-part-${index}`, room === "one" && "is-inline")} style={{ height: `${(pv / Math.max(v, 1)) * 100}%` }}>
                          {room ? (
                            <>
                              <b>{pv}</b>
                              <small>{part.short}</small>
                            </>
                          ) : null}
                        </span>
                      );
                    })}
              </motion.div>
            </button>
          );
        })}
        {tonight && (
          <div className="bar-col bar-col-next">
            <span className="bar-val">?</span>
            <motion.div className="bar bar-next" initial={false} animate={{ height: Math.max(PLOT * .92, 24) }} transition={t} />
          </div>
        )}
        <motion.div className="chart-line" initial={false} animate={{ bottom: lineY }} transition={t} aria-hidden="true">
          <span>{line}</span>
        </motion.div>
      </div>
      <div className="chart-axis">
        {list.map((game) => {
          const [, m, d] = game.date.split("-");
          return (
            <div key={game.date}>
              <TeamLogo abbr={game.opp} league={league} size={dense ? 16 : 26} />
              <b>
                {game.home ? "" : "@"}
                {game.opp}
              </b>
              {!dense && <span>{`${+m}/${+d}`}</span>}
            </div>
          );
        })}
        {tonight && (
          <div className="axis-next">
            <TeamLogo abbr={tonight.opp} league={league} size={dense ? 16 : 26} />
            <b>{tonight.label}</b>
            {!dense && <span>Tonight</span>}
          </div>
        )}
      </div>
      {pot && ghostAvg != null ? (
        <div className="chart-key">
          <span>
            <i className="key-ghost" />
            {pot.label} <b>{ghostAvg.toFixed(1)}</b>
          </span>
          <span>
            <i className="key-bar" />
            {statByKey(stat).label} <b>{valueAvg.toFixed(1)}</b>
          </span>
          <span>
            Converted <b>{Math.round((valueAvg / Math.max(ghostAvg, 0.1)) * 100)}%</b>
          </span>
        </div>
      ) : parts.length > 1 ? (
        <div className="chart-key">
          {parts.map((p, i) => (
            <span key={p.key}>
              <i className={`key-part key-part-${i}`} />
              {p.short} <b>{(list.reduce((n, g) => n + (g[p.key] ?? 0), 0) / Math.max(list.length, 1)).toFixed(1)}</b>
            </span>
          ))}
        </div>
      ) : null}
      {player ? (
        <GameCard
          game={list.find((g) => g.date === picked) || null}
          player={player}
          stat={stat}
          line={line}
          anchorRef={anchor}
          onClose={() => setPicked(null)}
        />
      ) : null}
    </div>
  );
}

// The windows as cards: hit rate over the line and the average for each.
// The picked one drives the chart.
export function WindowCards({ windows, value, onChange }) {
  return (
    <div className="windows" role="tablist" aria-label="Games">
      {windows.map((w) => {
        const pct = w.games ? Math.round((w.hits / w.games) * 100) : null;
        const tone = pct === null ? "" : pct >= 60 ? "good" : pct <= 40 ? "bad" : "";
        return (
          <button key={w.key} type="button" role="tab" aria-selected={w.key === value} className={cn("window", w.key === value && "is-on")} onClick={() => onChange(w.key)}>
            <span className="window-k">{w.label}</span>
            <span className={cn("window-pct", tone)}>{pct === null ? "–" : `${pct}%`}</span>
            <span className="window-avg">{w.games ? `Avg ${w.avg.toFixed(1)}` : "No games"}</span>
          </button>
        );
      })}
    </div>
  );
}
