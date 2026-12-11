import { motion, useReducedMotion } from "motion/react";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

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

// Shown toughest first, like the data: #1 allows the lowest field-goal %
// in that zone (red), #30 the highest (green). The owner asked for this
// order on the shot chart (Dec 8); other defense ranks still read #1 =
// allows the most.
const BUCKETS = [
  { to: 5, color: "#f87171", fill: "#f87171", label: "1–5 Tough" },
  { to: 10, color: "#f8717180", fill: "#8b464a", label: "6–10 Strong" },
  { to: 15, color: "#fbbf24", fill: "#eab308", label: "11–15 Average" },
  { to: 30, color: "#34d399", fill: "#16a34a", label: "16–30 Soft" },
];
const bucketOf = (rank) => BUCKETS.find((b) => rank <= b.to) || BUCKETS[3];
const colorOf = (rank) => bucketOf(rank).color;
const inkOf = colorOf;
const verdict = (rank) => (rank >= 16 ? { key: "soft", label: "Soft spot" } : rank <= 10 ? { key: "tough", label: "Tough spot" } : { key: "even", label: "Even" });

// Half court, baseline at the bottom, drawn to the usual shot-chart
// proportions: the three-point line a "U" about 60% of the width with
// straight sides to the baseline, corner boxes outside it, a narrow paint and
// a small restricted-area arc.
const W = 500;
const H = 400;
const ARC = "M95 400 L95 233 A155 155 0 0 1 405 233 L405 400";
const PAINT = { x: 173, y: 190, w: 156, h: 210 };
const RA = "M201 400 L201 341 A49 49 0 0 1 299 341 L299 400";
const LABELS = { ab3: [250, 42], c3l: [47, 344], c3r: [453, 344], mid: [250, 136], paint: [250, 244], ra: [250, 364] };

function weighted(keys, shots, zd) {
  let made = 0;
  let sum = 0;
  for (const k of keys) {
    const count = shots[k]?.[0];
    const rank = zd[k]?.[1];
    if (!count || rank == null) continue;
    made += count;
    sum += count * rank;
  }
  return made ? sum / made : 15;
}

// How tonight's opponent defends the zones where he makes his shots, for a
// stat (the data's zone rank, weighted by his makes: 30 = allows the most).
// Threes use his three-point zones; points and combos with points use them
// all. Null for other stats or with no shot data.
const SHOT_STATS = { pts: null, pra: null, pr: null, pa: null, tpm: THREES };
export function shotRank(playerId, opp, stat, profile) {
  if (!(stat in SHOT_STATS)) return null;
  const shots = profile ? profile.shots : api.shots(playerId);
  const zd = api.zoneDefense(opp);
  if (!shots || !zd) return null;
  const keys = SHOT_STATS[stat] || Object.keys(ZONES);
  if (!keys.some((k) => shots[k]?.[0])) return null;
  return weighted(keys, shots, zd);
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
      text: `${insidePct}% of his makes come inside the arc, ${100 - insidePct}% from three. His busiest zone, ${ZONES[top].toLowerCase()}, is #${zd[top][1]} for ${opp} (${zd[top][0].toFixed(1)}% allowed).`,
    },
    {
      title: "3-pointers",
      rank: weighted(THREES, shots, zd),
      text: `Most of his threes come from ${ZONES[topThree].toLowerCase().replace(/ 3$/, "")}, #${zd[topThree][1]} for ${opp} (${zd[topThree][0].toFixed(1)}% allowed).`,
    },
    {
      title: "2-pointers",
      rank: weighted(TWOS, shots, zd),
      text: `${opp} is #${zd.ra[1]} at the rim, #${zd.paint[1]} in the paint and #${zd.mid[1]} from midrange.`,
    },
  ];
  const fill = (k) => ({ fill: zd[k][1] >= 16 && ["paint", "mid"].includes(k) ? "#22c55e" : bucketOf(zd[k][1]).fill, fillOpacity: 1 });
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
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Share of made shots by zone, colored by ${opp}'s defense rank in each zone`}>
          <defs>
            <clipPath id="court-clip">
              <rect x="3" y="3" width={W - 6} height={H - 6} rx="16" />
            </clipPath>
          </defs>
          <motion.g clipPath="url(#court-clip)" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={t}>
            <rect className="court-base" x="0" y="0" width={W} height={H} />
            <rect x="0" y="0" width={W} height={H} style={fill("ab3")} />
            <rect x="0" y="287" width="95" height="113" style={fill("c3l")} />
            <rect x="405" y="287" width="95" height="113" style={fill("c3r")} />
            <path d={`${ARC} Z`} style={fill("mid")} />
            <rect x={PAINT.x} y={PAINT.y} width={PAINT.w} height={PAINT.h} style={fill("paint")} />
            <path d={`${RA} Z`} style={fill("ra")} />
          </motion.g>
          <g className="court-lines" clipPath="url(#court-clip)">
            <path d={ARC} />
            <path d="M0 287 H95 M405 287 H500" />
            <rect x={PAINT.x} y={PAINT.y} width={PAINT.w} height={PAINT.h} />
            <path d={RA} />
          </g>
          <rect className="court-border" x="3" y="3" width={W - 6} height={H - 6} rx="16" />
          {Object.entries(LABELS).map(([k, [x, y]], i) => {
            const corner = k.startsWith("c3");
            const w = corner ? 58 : 66;
            return (
              <motion.g key={k} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t, delay: reduce ? 0 : 0.08 + i * 0.04 }}>
                <rect className="court-pill" x={x - w / 2} y={y - 27} width={w} height="52" rx="13" />
                <text className="court-pct" x={x} y={y - 4} textAnchor="middle">
                  {share(k)}%
                </text>
                <rect x={x - 17} y={y + 4} width="34" height="16" rx="8" style={{ fill: colorOf(zd[k][1]) }} />
                <text className="court-rank" x={x} y={y + 16} textAnchor="middle">
                  #{zd[k][1]}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>
      <div className="zones">
        {Object.keys(ZONES)
          .slice()
          .sort((a, b) => shots[b][0] - shots[a][0])
          .map((k) => (
            <div className="zone" key={k}>
              <span className="zone-name">{ZONES[k]}</span>
              <span className="zone-pct">{share(k)}%</span>
              <span className="zone-rank" style={{ "--c": inkOf(zd[k][1]) }}>
                #{zd[k][1]}
              </span>
              <span className="zone-bar">
                <motion.i style={{ background: inkOf(zd[k][1]) }} initial={reduce ? false : { width: 0 }} animate={{ width: `${share(k)}%` }} transition={t} />
              </span>
            </div>
          ))}
      </div>
      <div className="court-legend">
        <span>{opp} defense rank by zone (#1 = toughest)</span>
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
