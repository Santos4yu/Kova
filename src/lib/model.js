// Kova's prop grade. It starts from what the player has done (a blend of his
// last 5, last 10 and season), then adjusts for tonight:
//   pace       - both teams' pace against the league's: more possessions,
//                more chances for every counting stat
//   defense    - what the opponent allows to his position in this stat
//                (defense vs position rank, 1 = allows the fewest)
//   shot chart - for scoring: his shots by zone against the field-goal %
//                the opponent allows in each zone, next to the league's
//   usage      - his recent usage against his season, plus teammates out
// Each adjustment is shown in the stat's own units, and they add up to the
// projection. The 0-100 score rates the matchup alone: pace, defense vs
// position and the shot chart, each read on its own scale (usage is about
// him, not the opponent, so it moves the projection but not the score). It
// doesn't change with the line; the over chance comes from the projection,
// the line and how much his games swing.
import * as api from "@/data/api";
import { partsOf, valueOf } from "@/data/stats";

const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const ordinal = (n) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return n + ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
};
// How strongly usage moves each stat (points follow it most).
const USAGE_WEIGHT = { pts: 1, tpm: 0.8, ast: 0.6, reb: 0.3, stl: 0.2, blk: 0.2, tov: 0.7 };
const DEFENSE_RANGE = 0.07; // the softest / toughest defense moves a stat about 7%
const PACE_WEIGHT = 0.9;
// Defense vs position and the shot chart both read the same defense on
// scoring, so the shot chart counts half to avoid counting it twice.
const SHOT_WEIGHT = 0.5;
const OUT_BUMP = 0.8; // usage points per teammate out tonight
const CAP = 0.12; // all of tonight's adjustments together stay within ±12%
const THREES = ["c3l", "c3r", "ab3"];
const ZONES = ["ra", "paint", "mid", "c3l", "c3r", "ab3"];

// Normal curve, for the hit chance.
function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

// The shot-chart multiplier on scoring: his zone mix and his own make rates,
// with each zone's rate moved by how this defense compares with the league.
function shotFactor(shots, zd, zones) {
  const league = api.leagueZones();
  let base = 0;
  let tonight = 0;
  for (const z of zones) {
    const [made, att] = shots[z] || [0, 0];
    if (!att) continue;
    const rate = made / att;
    base += att * rate;
    tonight += att * rate * (zd[z][0] / league[z]);
  }
  return base ? tonight / base : 1;
}

// The score, 0 to 100, rates tonight's matchup for this stat and doesn't
// move with the line. Each matchup piece reads -1 (as tough as it gets) to
// +1 (as soft as it gets):
//   defense vs position - rank 1..30 across the scale (counts half)
//   pace                - ±4% possessions against the league (a quarter)
//   shot chart          - ±6% on his usual make rate (a quarter, scaled by
//                         how much of the stat is scoring)
// 50 = no edge; 100 needs every piece at its softest. The over chance,
// which does depend on the line, is reported beside it.
const clamp1 = (x) => Math.max(-1, Math.min(1, x));
const PACE_FULL = 0.04;
const SHOT_FULL = 0.06;
function scoreOf({ defRead, paceRead, shotRead, shotShare }) {
  const pieces = [
    defRead != null && [defRead, 0.5],
    paceRead != null && [paceRead, 0.25],
    shotRead != null && shotShare > 0 && [shotRead, 0.25 * shotShare],
  ].filter(Boolean);
  const weight = pieces.reduce((n, [, w]) => n + w, 0);
  if (!weight) return 50;
  const read = pieces.reduce((n, [r, w]) => n + r * w, 0) / weight;
  return Math.max(0, Math.min(100, Math.round(50 + read * 50)));
}
const BANDS = [
  { min: 80, label: "Great matchup", tone: "a" },
  { min: 62, label: "Good matchup", tone: "b" },
  { min: 42, label: "Neutral", tone: "c" },
  { min: 25, label: "Tough matchup", tone: "d" },
  { min: 0, label: "Tough matchup", tone: "f" },
];

export function gradeProp(player, stat, line, profile) {
  if (!player?.opp) return null;
  // This season's games, preseason left out (last season's are there for
  // head to head); last season's when this one has none yet.
  const all = (profile ? profile.games : api.gameLog(player.id)).filter((g) => g.type !== "pre");
  const current = all.filter((g) => g.current !== false);
  const log = current.length ? current : all;
  if (!log.length) return null;
  const parts = partsOf(stat);
  const blend = (key) => 0.2 * avg(log.slice(0, 5).map((g) => g[key] ?? 0)) + 0.45 * avg(log.slice(0, 10).map((g) => g[key] ?? 0)) + 0.35 * avg(log.map((g) => g[key] ?? 0));
  const baseParts = Object.fromEntries(parts.map((k) => [k, blend(k)]));
  const base = Object.values(baseParts).reduce((a, b) => a + b, 0);

  // Pace
  const ours = api.teamRanks(player.team);
  const theirs = api.teamRanks(player.opp);
  const lp = api.leaguePace();
  const paceTonight = ours && theirs ? (ours.off.pace[0] + theirs.def.pace[0]) / 2 : lp;
  const paceF = 1 + (paceTonight / lp - 1) * PACE_WEIGHT;
  let paceDelta = base * (paceF - 1);

  // Defense vs position, part by part
  const defensePos = api.defensePosition(player, stat);
  const dvp = api.matchup(player.opp, defensePos);
  let defDelta = 0;
  const defRanks = [];
  for (const k of parts) {
    const rank = dvp?.[k]?.szn?.[1];
    if (!rank) continue;
    defRanks.push(rank);
    defDelta += baseParts[k] * (((rank - 15.5) / 14.5) * DEFENSE_RANGE);
  }
  const defRank = defRanks.length ? Math.round(avg(defRanks)) : null;

  // Shot chart (scoring only)
  const shots = profile ? profile.shots : api.shots(player.id);
  const zd = api.zoneDefense(player.opp);
  let shotDelta = 0;
  let shotF = 1;
  if (shots && zd) {
    if (parts.includes("pts")) {
      shotF = shotFactor(shots, zd, ZONES);
      shotDelta += baseParts.pts * (shotF - 1) * SHOT_WEIGHT;
    }
    if (parts.includes("tpm")) {
      const f3 = shotFactor(shots, zd, THREES);
      shotDelta += baseParts.tpm * (f3 - 1) * SHOT_WEIGHT;
      if (!parts.includes("pts")) shotF = f3;
    }
  }

  // Usage: recent against season, plus a bump for a teammate out tonight
  const use = profile ? profile.usage : api.usage(player.id);
  let useDelta = 0;
  let useNow = null;
  const outBump = player.out?.length ? OUT_BUMP * player.out.length : 0;
  if (use) {
    useNow = 0.5 * use.l5 + 0.5 * use.season + outBump;
    const ratio = useNow / use.season - 1;
    for (const k of parts) useDelta += baseParts[k] * ratio * (USAGE_WEIGHT[k] ?? 0.3);
  }

  // Keep the total within the cap, scaling every adjustment by the same
  // amount so their shares stay as shown.
  const raw = paceDelta + defDelta + shotDelta + useDelta;
  const limit = base * CAP;
  const squeeze = Math.abs(raw) > limit ? limit / Math.abs(raw) : 1;
  [paceDelta, defDelta, shotDelta, useDelta] = [paceDelta, defDelta, shotDelta, useDelta].map((d) => d * squeeze);
  const projection = base + paceDelta + defDelta + shotDelta + useDelta;
  const values = log.map((g) => valueOf(g, stat));
  const mean = avg(values);
  const sd = Math.max(1, Math.sqrt(avg(values.map((v) => (v - mean) ** 2))));
  const prob = 1 - phi((line - projection) / sd);
  const pct = Math.round(prob * 100);
  // The matchup pieces on their own scales, for the score.
  const paceRead = ours && theirs ? clamp1((paceTonight / lp - 1) / PACE_FULL) : null;
  const defRead = defRanks.length ? clamp1((avg(defRanks) - 15.5) / 14.5) : null;
  const scoring = (baseParts.pts || 0) + (baseParts.tpm || 0);
  const shotShare = shots && zd && base ? Math.min(1, scoring / base) : 0;
  const shotRead = shotShare ? clamp1((shotF - 1) / SHOT_FULL) : null;
  const score = scoreOf({ defRead, paceRead, shotRead, shotShare });
  const band = BANDS.find((b) => score >= b.min);

  const paceRankOurs = ours?.off.pace[1];
  const paceRankTheirs = theirs?.def.pace[1];
  const factors = [
    {
      key: "pace",
      label: "Pace",
      delta: paceDelta,
      note: ours && theirs ? `${player.team} ${ordinal(paceRankOurs)} fastest, ${player.opp} ${ordinal(paceRankTheirs)}: about ${paceTonight.toFixed(1)} possessions` : "No pace numbers yet",
    },
    {
      key: "defense",
      label: "Defense vs position",
      delta: defDelta,
      note: defRank ? `${player.opp} is #${31 - defRank} vs ${({ G: "guards", F: "forwards", C: "centers" })[defensePos] || api.positionLabel(defensePos)}: ${defRank > 15 ? `allows the ${ordinal(31 - defRank)} most` : `allows the ${ordinal(defRank)} fewest`}` : "No defense numbers yet",
    },
    parts.some((k) => k === "pts" || k === "tpm") && {
      key: "shots",
      label: "Shot chart",
      delta: shotDelta,
      note: shots && zd ? `His zones against ${player.opp}: ${shotF >= 1 ? "+" : ""}${((shotF - 1) * 100).toFixed(1)}% on his usual make rate` : "No shot data yet",
    },
    {
      key: "usage",
      label: "Usage",
      delta: useDelta,
      note: use ? `${use.l5.toFixed(1)}% last 5, ${use.season.toFixed(1)}% season${outBump ? `, ${player.out.join(", ")} out` : ""}` : "No usage numbers yet",
    },
  ].filter(Boolean);

  return { base, projection, prob, pct, score, sd, line, label: band.label, tone: band.tone, factors };
}
