import { motion, useReducedMotion } from "motion/react";
import { CountUp } from "@/components/ui/CountUp";
import { Glass } from "@/components/ui/Glass";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const sign = (n) => (Math.abs(n) < 0.05 ? "0.0" : (n > 0 ? "+" : "−") + Math.abs(n).toFixed(1));

// The model's score for the over, 0 to 100, in a ring filled to match, then
// the projection against the line and what moved it.
export function GradeCard({ grade, unit, delay, compact = false }) {
  const reduce = useReducedMotion();
  if (!grade) return null;
  const Details = compact ? "details" : "div";
  const r = 34;
  const c = 2 * Math.PI * r;
  const biggest = Math.max(...grade.factors.map((f) => Math.abs(f.delta)), 0.5);
  return (
    <Glass className="panel grade o-grade" delay={delay}>
      <div className="grade-top">
        <div className={cn("grade-ring", `tone-${grade.tone}`)}>
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <circle cx="40" cy="40" r={r} className="grade-track" />
            <motion.circle
              cx="40"
              cy="40"
              r={r}
              className="grade-fill"
              strokeDasharray={c}
              initial={reduce ? false : { strokeDashoffset: c }}
              animate={{ strokeDashoffset: c * (1 - grade.score / 100) }}
              transition={{ ...soft, duration: 0.8 }}
            />
          </svg>
          <b>
            <CountUp value={grade.score} ms={700} />
            <small>/100</small>
          </b>
        </div>
        <div className="grade-sum">
          <div className="grade-head">
            <h2>Kova score</h2>
            <span className={cn("tag", `tag-grade-${grade.tone}`)}>{grade.label}</span>
          </div>
          <div className="grade-nums">
            <div>
              <span>Projected</span>
              <b>
                <CountUp value={grade.projection} digits={1} ms={600} />
                <small> {unit}</small>
              </b>
            </div>
            <div>
              <span>Line</span>
              <b>{grade.line}</b>
            </div>
            <div>
              <span>Over chance</span>
              <b className={cn(grade.pct >= 56 ? "good" : grade.pct < 50 ? "bad" : "")}>
                <CountUp value={grade.pct} ms={600} />%
              </b>
            </div>
          </div>
        </div>
      </div>
      <Details className={compact ? "grade-details" : "grade-details-open"}>
      {compact && <summary>Score breakdown</summary>}
      <div className="factors">
        <div className="factor factor-base">
          <span className="factor-k">His form</span>
          <span className="factor-note">Last 5, last 10 and season blended</span>
          <span className="factor-v">{grade.base.toFixed(1)}</span>
        </div>
        {grade.factors.map((f) => {
          const share = Math.min(1, Math.abs(f.delta) / biggest) * 50;
          const up = f.delta >= 0;
          return (
            <div className="factor" key={f.key}>
              <span className="factor-k">{f.label}</span>
              <span className="factor-note">{f.note}</span>
              <span className={cn("factor-v", Math.abs(f.delta) < 0.05 ? "" : up ? "good" : "bad")}>{sign(f.delta)}</span>
              <span className="factor-bar" aria-hidden="true">
                <i className="factor-mid" />
                <motion.i
                  className={cn("factor-fill", up ? "is-up" : "is-down")}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${share}%` }}
                  transition={soft}
                  style={up ? { left: "50%" } : { right: "50%" }}
                />
              </span>
            </div>
          );
        })}
      </div>
      </Details>
    </Glass>
  );
}

export function GradeChip({ grade }) {
  if (!grade) return null;
  return <span className={cn("grade-chip", `tone-${grade.tone}`)}>{grade.score}</span>;
}
