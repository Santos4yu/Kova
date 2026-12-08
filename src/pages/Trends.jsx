import { motion, useReducedMotion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { GradeChip } from "@/research/Grade";
import { gradeProp } from "@/lib/model";
import { Glass } from "@/components/ui/Glass";
import { Empty, Failed, Loading } from "@/components/ui/State";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { partsOf, statByKey } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const STAT_NAMES = { recYds: "Rec yards" };
// What tonight's opponent allows to his position in this stat (defense vs
// position, season rank; 30 = allows the most). Combos average their parts.
function matchupRank(p, stat) {
  const rows = api.matchup(p.opp, p.pos);
  if (!rows) return null;
  const ranks = partsOf(stat).map((k) => rows[k]?.szn?.[1]).filter(Boolean);
  return ranks.length ? Math.round(ranks.reduce((a, b) => a + b, 0) / ranks.length) : null;
}
const rate = (list) => Math.round((list.filter(Boolean).length / list.length) * 100);
const sorters = {
  grade: (a, b) => (b.grade?.score ?? 0) - (a.grade?.score ?? 0),
  rate: (a, b) => rate(b.hits) - rate(a.hits) || rate(b.hits.slice(0, 5)) - rate(a.hits.slice(0, 5)),
  streak: (a, b) => b.streak - a.streak,
  matchup: (a, b) => (b.mrank ?? 0) - (a.mrank ?? 0),
};
const tone = (pct) => (pct >= 70 ? "good" : pct <= 40 ? "bad" : "");

// Props whose recent games clear tonight's line: hit rate over the last 5
// and 10, the run of games behind it, and how soft the matchup is. Tap one
// to open its research.
export function Trends({ league, onOpen }) {
  const [sort, setSort] = useState("grade");
  const reduce = useReducedMotion();
  const data = api.useTrends();
  // Each row's score needs his games: loaded a few at a time.
  api.usePlayers([...new Set(api.trends(league).map((row) => row.id))]);
  if (league !== "NBA") return <Empty>NFL numbers aren't connected yet. NBA is live.</Empty>;
  if (data.status === "loading") return <Loading label="Loading trends" rows={5} />;
  if (data.status === "error") return <Failed onRetry={data.retry} what="trends" />;
  const rows = api
    .trends(league)
    .map((row) => {
      const p = api.player(row.id);
      return { ...row, grade: gradeProp(p, row.stat, row.line), mrank: matchupRank(p, row.stat) };
    })
    .sort(sorters[sort]);
  return (
    <>
      <div className="page-head">
        <h1>Trends</h1>
        <Segmented
          label="Sort"
          size="sm"
          options={[
            { value: "grade", label: "Score" },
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
              <span>Score</span>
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
              const soft = row.mrank != null && row.mrank >= 21;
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
                  <PlayerPhoto player={p} height={44} />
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
                  <span className="trend-grade">
                    <GradeChip grade={row.grade} />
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
          <p className="empty">No trends right now. They show up once tonight's PrizePicks lines are posted.</p>
        )}
      </Glass>
    </>
  );
}

const softSpring = soft;
