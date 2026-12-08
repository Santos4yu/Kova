import { motion, useReducedMotion } from "motion/react";
import { valueOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const HEIGHT = 172; // bar area, px
const PLOT = HEIGHT - 20; // room above the tallest bar for its number

// Recent games as bars, oldest on the left: green over the line, red under.
// Bars grow in when the page opens and glide when the stat, window or line
// changes; the dashed line slides to the new number.
export function TrendChart({ games, stat, line }) {
  const reduce = useReducedMotion();
  const list = games.slice().reverse();
  const values = list.map((g) => valueOf(g, stat));
  const top = Math.max(line * 1.25, ...values, 1);
  const lineY = (line / top) * PLOT;
  const dense = list.length > 12;
  const t = reduce ? { duration: 0 } : soft;
  return (
    <div className={cn("chart", dense && "is-dense")} style={{ "--cols": Math.max(list.length, 1) }}>
      <div className="chart-bars" style={{ height: HEIGHT }}>
        {list.map((game, i) => {
          const v = values[i];
          const hit = v > line;
          return (
            <div className="bar-col" key={game.date}>
              <motion.span className="bar-val" initial={false} animate={{ y: 0, opacity: 1 }} transition={t}>
                {v}
              </motion.span>
              <motion.div
                className={cn("bar", hit ? "is-hit" : "is-miss")}
                initial={reduce ? false : { height: 0 }}
                animate={{ height: Math.max((v / top) * PLOT, 3) }}
                transition={{ ...t, delay: reduce ? 0 : i * 0.018 }}
              />
            </div>
          );
        })}
        <motion.div className="chart-line" initial={false} animate={{ bottom: lineY }} transition={t} aria-hidden="true" />
      </div>
      <div className="chart-axis">
        {list.map((game) => {
          const [, m, d] = game.date.split("-");
          return (
            <div key={game.date}>
              <b>
                {game.home ? "" : "@"}
                {game.opp}
              </b>
              {!dense && <span>{`${+m}/${+d}`}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
