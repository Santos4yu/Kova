import { motion, useReducedMotion } from "motion/react";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { partsOf, statByKey, valueOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const HEIGHT = 196; // bar area, px
const PLOT = HEIGHT - 22; // room above the tallest bar for its number
const SEGMENT_LABEL = 22; // a combo's part shows its number when it is this tall

// Recent games as bars, oldest on the left: green over the line, red under,
// combos split into their parts. The area over the line is washed green and
// under it red; tonight's game waits at the end as a dashed slot. Bars grow
// in when the page opens and glide when the stat, window or line changes.
export function TrendChart({ games, stat, line, tonight, league = "NBA" }) {
  const reduce = useReducedMotion();
  const list = games.slice().reverse();
  const parts = partsOf(stat);
  const values = list.map((g) => valueOf(g, stat));
  const top = Math.max(line * 1.3, ...values, 1);
  const scale = (v) => (v / top) * PLOT;
  const lineY = scale(line);
  const dense = list.length > 12;
  const t = reduce ? { duration: 0 } : soft;
  const cols = list.length + (tonight ? 1 : 0);
  return (
    <div className={cn("chart", dense && "is-dense")} style={{ "--cols": Math.max(cols, 1) }}>
      <div className="chart-bars" style={{ height: HEIGHT }}>
        <motion.div className="chart-wash chart-wash-over" initial={false} animate={{ height: HEIGHT - lineY }} transition={t} aria-hidden="true" />
        <motion.div className="chart-wash chart-wash-under" initial={false} animate={{ height: lineY }} transition={t} aria-hidden="true" />
        {list.map((game, i) => {
          const v = values[i];
          const hit = v > line;
          const h = Math.max(scale(v), 3);
          return (
            <div className="bar-col" key={game.date}>
              <span className="bar-val">{v}</span>
              <motion.div
                className={cn("bar", hit ? "is-hit" : "is-miss")}
                initial={reduce ? false : { height: 0 }}
                animate={{ height: h }}
                transition={{ ...t, delay: reduce ? 0 : i * 0.02 }}
              >
                {parts.length > 1 &&
                  parts
                    .slice()
                    .reverse()
                    .map((part, j) => {
                      const pv = game[part] ?? 0;
                      const ph = (pv / Math.max(v, 1)) * 100;
                      return (
                        <span key={part} className={cn("seg-part", `seg-part-${parts.length - 1 - j}`)} style={{ height: `${ph}%` }}>
                          {!dense && (pv / top) * PLOT >= SEGMENT_LABEL ? (
                            <>
                              <b>{pv}</b>
                              <small>{statByKey(part).short}</small>
                            </>
                          ) : null}
                        </span>
                      );
                    })}
              </motion.div>
            </div>
          );
        })}
        {tonight && (
          <div className="bar-col bar-col-next">
            <span className="bar-val">?</span>
            <motion.div className="bar bar-next" initial={false} animate={{ height: Math.max(lineY, 24) }} transition={t} />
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
              <TeamLogo abbr={game.opp} league={league} size={dense ? 14 : 20} />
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
            <TeamLogo abbr={tonight.opp} league={league} size={dense ? 14 : 20} />
            <b>{tonight.label}</b>
            {!dense && <span>Tonight</span>}
          </div>
        )}
      </div>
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
