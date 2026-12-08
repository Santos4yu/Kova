import { motion, useReducedMotion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Glass } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { statByKey } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const STAT_NAMES = { recYds: "Rec yards" };
const rate = (list) => Math.round((list.filter(Boolean).length / list.length) * 100);
const sorters = {
  rate: (a, b) => rate(b.hits) - rate(a.hits) || rate(b.hits.slice(0, 5)) - rate(a.hits.slice(0, 5)),
  streak: (a, b) => b.streak - a.streak,
  matchup: (a, b) => b.rank - a.rank,
};
const tone = (pct) => (pct >= 70 ? "good" : pct <= 40 ? "bad" : "");

// Props whose recent games clear tonight's line: hit rate over the last 5
// and 10, the run of games behind it, and how soft the matchup is. Tap one
// to open its research.
export function Trends({ league, onOpen }) {
  const [sort, setSort] = useState("rate");
  const reduce = useReducedMotion();
  const rows = api.trends(league).slice().sort(sorters[sort]);
  return (
    <>
      <div className="page-head">
        <h1>Trends</h1>
        <Segmented
          label="Sort"
          size="sm"
          options={[
            { value: "rate", label: "Hit rate" },
            { value: "streak", label: "Streak" },
            { value: "matchup", label: "Matchup" },
          ]}
          value={sort}
          onChange={setSort}
        />
      </div>
      <Glass className="panel panel-list">
        {rows.length ? (
          <>
            <div className="trend-cols" aria-hidden="true">
              <span />
              <span style={{ textAlign: "left" }}>Player</span>
              <span>L5</span>
              <span>L10</span>
              <span>Last 10</span>
              <span />
            </div>
            {rows.map((row, i) => {
              const p = api.player(row.id);
              const l5 = rate(row.hits.slice(0, 5));
              const l10 = rate(row.hits);
              const label = STAT_NAMES[row.stat] || statByKey(row.stat).label;
              const soft = row.rank >= 21;
              return (
                <motion.button
                  layout={!reduce}
                  transition={softSpring}
                  type="button"
                  className="trend"
                  key={`${row.id}-${row.stat}`}
                  onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { ...softSpring, delay: reduce ? 0 : i * 0.03 } }}
                >
                  <Avatar name={p.name} team={p.team} color={api.team(p.team).color} size={40} />
                  <span className="trend-who">
                    <strong>
                      {p.name} {soft && <span className="tag tag-soft">Soft D</span>}
                    </strong>
                    <small>
                      <b>O {row.line}</b>
                      {label}
                      <span className="trend-game"> · {p.next}</span>
                    </small>
                  </span>
                  <span className="trend-rate">
                    <b className={tone(l5)}>{l5}%</b>
                    <small>{row.hits.slice(0, 5).filter(Boolean).length}/5</small>
                  </span>
                  <span className="trend-rate">
                    <b className={tone(l10)}>{l10}%</b>
                    <small>{row.streak ? `${row.streak} in a row` : `${row.hits.filter(Boolean).length}/10`}</small>
                  </span>
                  <span className="trend-dots" aria-hidden="true">
                    {row.hits
                      .slice()
                      .reverse()
                      .map((h, j) => (
                        <i key={j} className={h ? "is-hit" : "is-miss"} />
                      ))}
                  </span>
                  <ChevronRight size={16} className="trend-go" />
                </motion.button>
              );
            })}
          </>
        ) : (
          <p className="empty">No trends right now. They show up before tonight's games.</p>
        )}
      </Glass>
    </>
  );
}

const softSpring = soft;
