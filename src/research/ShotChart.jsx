import { motion, useReducedMotion } from "motion/react";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { soft } from "@/lib/motion";
import { cn, ordinal } from "@/lib/utils";

const ZONES = {
  ra: "At the rim",
  paint: "In the paint",
  mid: "Midrange",
  c3l: "Left corner 3",
  c3r: "Right corner 3",
  ab3: "Above-the-break 3",
};
const THREES = ["c3l", "c3r", "ab3"];
const TWOS = ["ra", "paint", "mid"];

// Rank 1 allows the lowest field-goal % (toughest), 30 the highest.
const BUCKETS = [
  { to: 6, color: "#f25563", label: "1–6" },
  { to: 12, color: "#ff8a4c", label: "7–12" },
  { to: 18, color: "#ffc95c", label: "13–18" },
  { to: 24, color: "#a6e36b", label: "19–24" },
  { to: 30, color: "#3ee38f", label: "25–30" },
];
const colorOf = (rank) => (BUCKETS.find((b) => rank <= b.to) || BUCKETS[4]).color;
const verdict = (rank) => (rank >= 19 ? { key: "soft", label: "Soft spot" } : rank <= 12 ? { key: "tough", label: "Tough spot" } : { key: "even", label: "Even" });

// Half court, 10 units a foot, baseline at the bottom. The corners are drawn
// a little wider than life so their numbers fit.
const HOOP = { x: 250, y: 418 };
const LABELS = { ab3: [250, 118], c3l: [36, 404], c3r: [464, 404], mid: [250, 246], paint: [250, 318], ra: [250, 438] };

function weighted(keys, shots, zd) {
  let made = 0;
  let sum = 0;
  for (const k of keys) {
    made += shots[k][0];
    sum += shots[k][0] * zd[k][1];
  }
  return made ? sum / made : 15;
}

// Where the player makes his shots, on a court colored by how tonight's
// opponent defends each zone. Three short reads below.
export function ShotChart({ playerId, opp, delay }) {
  const shots = api.shots(playerId);
  const zd = api.zoneDefense(opp);
  const reduce = useReducedMotion();
  if (!shots || !zd) {
    return (
      <Glass className="panel" delay={delay}>
        <PanelHead title="Shot chart" />
        <p className="empty">No shot data for this matchup yet.</p>
      </Glass>
    );
  }
  const totalMade = Object.values(shots).reduce((n, [m]) => n + m, 0) || 1;
  const share = (k) => Math.round((shots[k][0] / totalMade) * 100);
  const inside = TWOS.reduce((n, k) => n + shots[k][0], 0);
  const insidePct = Math.round((inside / totalMade) * 100);
  const top = Object.keys(ZONES).sort((a, b) => shots[b][0] - shots[a][0])[0];
  const topThree = THREES.slice().sort((a, b) => shots[b][0] - shots[a][0])[0];
  const reads = [
    {
      title: "Points",
      rank: weighted(Object.keys(ZONES), shots, zd),
      text: `${insidePct}% of his makes come inside the arc, ${100 - insidePct}% from three. His busiest zone, ${ZONES[top].toLowerCase()}, faces the ${ordinal(zd[top][1])}-ranked defense there.`,
    },
    {
      title: "3-pointers",
      rank: weighted(THREES, shots, zd),
      text: `Most of his threes come from ${ZONES[topThree].toLowerCase().replace(/ 3$/, "")}, where ${opp} ranks ${ordinal(zd[topThree][1])} (${zd[topThree][0].toFixed(1)}% allowed).`,
    },
    {
      title: "2-pointers",
      rank: weighted(TWOS, shots, zd),
      text: `${opp} ranks ${ordinal(zd.ra[1])} at the rim, ${ordinal(zd.paint[1])} in the paint and ${ordinal(zd.mid[1])} from midrange.`,
    },
  ];
  const fill = (k) => ({ fill: colorOf(zd[k][1]) });
  const t = reduce ? { duration: 0 } : soft;
  return (
    <Glass className="panel" delay={delay}>
      <PanelHead
        title="Shot chart"
        aside={
          <span className="aside-team">
            vs <TeamLogo abbr={opp} size={18} /> {api.team(opp).name} defense
          </span>
        }
      />
      <div className="court">
        <svg viewBox="0 0 500 470" role="img" aria-label={`Share of made shots by zone, colored by ${opp}'s defense rank in each zone`}>
          <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={t}>
            <rect x="0" y="0" width="500" height="470" style={fill("ab3")} />
            <rect x="0" y="331" width="70" height="139" style={fill("c3l")} />
            <rect x="430" y="331" width="70" height="139" style={fill("c3r")} />
            <path d={`M70 470 L70 331 A200 200 0 0 1 430 331 L430 470 Z`} style={fill("mid")} />
            <rect x="175" y="270" width="150" height="200" style={fill("paint")} />
            <path d={`M205 470 L205 ${HOOP.y} A45 45 0 0 1 295 ${HOOP.y} L295 470 Z`} style={fill("ra")} />
          </motion.g>
          <g className="court-lines">
            <rect x="2" y="2" width="496" height="466" rx="6" />
            <path d="M70 470 L70 331 A200 200 0 0 1 430 331 L430 470" />
            <rect x="175" y="270" width="150" height="200" />
            <path d={`M205 470 L205 ${HOOP.y} A45 45 0 0 1 295 ${HOOP.y} L295 470`} />
          </g>
          {Object.entries(LABELS).map(([k, [x, y]], i) => (
            <motion.g key={k} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t, delay: reduce ? 0 : 0.08 + i * 0.04 }}>
              <rect className="court-pill" x={x - (k.startsWith("c3") ? 30 : 34)} y={y - 24} width={k.startsWith("c3") ? 60 : 68} height="46" rx="12" />
              <text className="court-pct" x={x} y={y - 2} textAnchor="middle">
                {share(k)}%
              </text>
              <text className="court-rank" x={x} y={y + 15} textAnchor="middle">
                #{zd[k][1]}
              </text>
            </motion.g>
          ))}
        </svg>
      </div>
      <div className="court-legend">
        <span>{opp} rank by zone, 1 toughest</span>
        {BUCKETS.map((b) => (
          <span key={b.label} className="court-key">
            <i style={{ background: b.color }} />
            {b.label}
          </span>
        ))}
      </div>
      <div className="reads">
        {reads.map((r) => {
          const v = verdict(r.rank);
          return (
            <div className="read" key={r.title}>
              <div className="read-head">
                <strong>{r.title}</strong>
                <span className={cn("tag", `tag-${v.key}`)}>{v.label}</span>
              </div>
              <p>{r.text}</p>
            </div>
          );
        })}
      </div>
    </Glass>
  );
}
