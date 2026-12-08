// Placeholder numbers in the shapes the existing data code returns, so the
// pages can be built and checked before the live data is connected.

let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export const TEAMS = {
  NYK: { name: "Knicks", color: "#1d428a" },
  BOS: { name: "Celtics", color: "#007a33" },
  GSW: { name: "Warriors", color: "#1d428a" },
  NOP: { name: "Pelicans", color: "#0c2340" },
  DEN: { name: "Nuggets", color: "#0e2240" },
  LAL: { name: "Lakers", color: "#552583" },
  KC: { name: "Chiefs", color: "#e31837" },
  BUF: { name: "Bills", color: "#00338d" },
};

export const PLAYERS = [
  { id: "nba-brunson", league: "NBA", name: "Jalen Brunson", team: "NYK", position: "Guard", pos: "G", opp: "BOS", home: true, next: "vs BOS · 7:30 PM", out: ["Towns"] },
  { id: "nba-jokic", league: "NBA", name: "Nikola Jokic", team: "DEN", position: "Center", pos: "C", opp: "LAL", home: false, next: "@ LAL · 10:00 PM", out: [] },
  { id: "nba-curry", league: "NBA", name: "Stephen Curry", team: "GSW", position: "Guard", pos: "G", opp: "NOP", home: false, next: "@ NOP · 8:00 PM", out: ["Green"] },
  { id: "nba-tatum", league: "NBA", name: "Jayson Tatum", team: "BOS", position: "Forward", pos: "F", opp: "NYK", home: false, next: "@ NYK · 7:30 PM", out: [] },
  { id: "nfl-kelce", league: "NFL", name: "Travis Kelce", team: "KC", position: "Tight end", pos: "TE", opp: "BUF", home: true, next: "vs BUF · Sun 4:25 PM", out: [] },
];

const OPPS = ["MIA", "@ORL", "PHI", "@CHI", "BOS", "@TOR", "IND", "@CLE", "MIL", "@ATL", "CHA", "@DET", "BKN", "@WAS", "BOS", "@MIA", "ORL", "@PHI", "TOR", "@BOS"];
const BASE = {
  "nba-brunson": { pts: 26, reb: 3.5, ast: 7, tpm: 2.6, stl: 0.9, blk: 0.2, tov: 2.4, min: 35 },
  "nba-jokic": { pts: 28, reb: 12.5, ast: 9.8, tpm: 1.4, stl: 1.4, blk: 0.8, tov: 3.1, min: 36 },
  "nba-curry": { pts: 25, reb: 4.4, ast: 6, tpm: 4.6, stl: 1.1, blk: 0.3, tov: 3, min: 33 },
  "nba-tatum": { pts: 27, reb: 8.4, ast: 5.2, tpm: 3.1, stl: 1, blk: 0.6, tov: 2.7, min: 36 },
};

function makeLog(id) {
  const base = BASE[id] || BASE["nba-brunson"];
  const wobble = (x, spread) => Math.max(0, Math.round(x + (rnd() - 0.5) * spread));
  return OPPS.map((label, i) => {
    const home = !label.startsWith("@");
    const date = new Date(2026, 11, 7 - i * 2 - (i > 9 ? 1 : 0));
    return {
      date: date.toISOString().slice(0, 10),
      opp: label.replace("@", ""),
      home,
      win: rnd() > 0.38,
      min: wobble(base.min, 8),
      pts: wobble(base.pts + (home ? 1 : -1), 18),
      reb: wobble(base.reb, base.reb * 0.9),
      ast: wobble(base.ast, base.ast * 0.9),
      tpm: wobble(base.tpm, 4),
      stl: wobble(base.stl, 2),
      blk: wobble(base.blk, 1.4),
      tov: wobble(base.tov, 3),
      rest: i % 6 === 0 ? 0 : i % 4 === 0 ? 2 : 1,
      without: i % 5 === 2 ? ["Hart"] : i % 7 === 3 ? ["Towns"] : [],
    };
  });
}

export const GAME_LOGS = Object.fromEntries(Object.keys(BASE).map((id) => [id, makeLog(id)]));

// Same shape as the existing league context: what each team allows to each
// position, per game, and its rank (1 = allows the fewest of 30).
export const DVP = {
  BOS: { G: { pts: [54.28, 3], reb: [15.85, 13], ast: [15.48, 10], tpm: [7.93, 20], stl: [3.46, 1], blk: [1.37, 11] }, F: { pts: [41.2, 9], reb: [17.1, 18], ast: [7.6, 15], tpm: [4.1, 7], stl: [2.6, 9], blk: [1.9, 20] } },
  NYK: { F: { pts: [44.9, 22], reb: [18.6, 26], ast: [8.3, 21], tpm: [4.9, 19], stl: [2.9, 17], blk: [2.2, 24] } },
  NOP: { G: { pts: [61.7, 27], reb: [17.2, 22], ast: [17.9, 26], tpm: [9.4, 28], stl: [4.1, 15], blk: [1.6, 18] } },
  LAL: { C: { pts: [24.8, 26], reb: [14.9, 28], ast: [4.6, 24], tpm: [1.2, 17], stl: [1.4, 19], blk: [2.1, 25] } },
};

export const DEFAULT_LINES = { pts: 26.5, reb: 3.5, ast: 6.5, tpm: 2.5, pra: 36.5, pr: 29.5, pa: 33.5, ra: 10.5, stl: 0.5, blk: 0.5, tov: 2.5 };

export const TRENDS = [
  { id: "nba-brunson", stat: "pts", line: 25.5, hits: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1], streak: 3, rank: 27, league: "NBA" },
  { id: "nba-jokic", stat: "ra", line: 21.5, hits: [1, 1, 1, 1, 1, 1, 1, 0, 1, 1], streak: 7, rank: 28, league: "NBA" },
  { id: "nba-curry", stat: "tpm", line: 4.5, hits: [1, 0, 1, 1, 1, 0, 1, 1, 0, 1], streak: 1, rank: 28, league: "NBA" },
  { id: "nba-tatum", stat: "reb", line: 7.5, hits: [1, 1, 1, 0, 1, 1, 1, 1, 0, 0], streak: 0, rank: 26, league: "NBA" },
  { id: "nfl-kelce", stat: "recYds", line: 52.5, hits: [1, 0, 1, 1, 0, 1, 1, 1, 0, 1], streak: 1, rank: 24, league: "NFL" },
];

export const MONEYLINES = [
  { id: "g1", league: "NBA", time: "7:30 PM", away: { team: "BOS", price: -145, chance: 0.58, record: "17-6" }, home: { team: "NYK", price: 124, chance: 0.42, record: "15-9" } },
  { id: "g2", league: "NBA", time: "8:00 PM", away: { team: "GSW", price: -210, chance: 0.66, record: "14-10" }, home: { team: "NOP", price: 176, chance: 0.34, record: "8-16" } },
  { id: "g3", league: "NBA", time: "10:00 PM", away: { team: "DEN", price: 105, chance: 0.49, record: "16-8" }, home: { team: "LAL", price: -125, chance: 0.51, record: "15-8" } },
  { id: "g4", league: "NFL", time: "Sun 4:25 PM", away: { team: "BUF", price: 118, chance: 0.45, record: "9-4" }, home: { team: "KC", price: -138, chance: 0.55, record: "10-3" } },
];
