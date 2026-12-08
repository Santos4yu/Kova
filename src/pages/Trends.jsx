import { motion, useReducedMotion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Glass } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { statByKey } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn, ordinal } from "@/lib/utils";

const STAT_NAMES = { recYds: "Rec yards" };
const sorters = {
  rate: (a, b) => b.hits.filter(Boolean).length - a.hits.filter(Boolean).length,
  streak: (a, b) => b.streak - a.streak,
  matchup: (a, b) => b.rank - a.rank,
};

// Props whose recent games clear tonight's line: hit rate, streak and how
// soft the matchup is. Tap one to open its research.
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
          rows.map((row, i) => {
            const p = api.player(row.id);
            const hit = row.hits.filter(Boolean).length;
            const label = STAT_NAMES[row.stat] || statByKey(row.stat).label;
            return (
              <motion.button
                layout={!reduce}
                transition={soft}
                type="button"
                className="trend"
                key={`${row.id}-${row.stat}`}
                onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: { ...soft, delay: reduce ? 0 : i * 0.03 } }}
              >
                <Avatar name={p.name} team={p.team} color={api.team(p.team).color} size={40} />
                <span className="trend-who">
                  <strong>{p.name}</strong>
                  <small>
                    Over {row.line} {label} · {p.next}
                  </small>
                </span>
                <span className="trend-dots" aria-label={`${hit} of 10`}>
                  {row.hits
                    .slice()
                    .reverse()
                    .map((h, j) => (
                      <i key={j} className={h ? "is-hit" : "is-miss"} />
                    ))}
                </span>
                <span className="trend-stats">
                  <b className={cn(hit >= 7 && "good")}>{hit}/10</b>
                  <small>{sort === "matchup" ? `${ordinal(31 - row.rank)} softest` : row.streak ? `${row.streak} straight` : "Missed last"}</small>
                </span>
                <ChevronRight size={16} className="trend-go" />
              </motion.button>
            );
          })
        ) : (
          <p className="empty">No trends right now. They show up before tonight's games.</p>
        )}
      </Glass>
    </>
  );
}
