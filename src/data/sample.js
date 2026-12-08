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
  { id: "nba-brunson", espnId: 3934672, league: "NBA", name: "Jalen Brunson", team: "NYK", position: "Guard", pos: "G", opp: "BOS", home: true, next: "vs BOS · 7:30 PM", out: ["Towns"], rest: 1 },
  { id: "nba-jokic", espnId: 3112335, league: "NBA", name: "Nikola Jokic", team: "DEN", position: "Center", pos: "C", opp: "LAL", home: false, next: "@ LAL · 10:00 PM", out: [], rest: 2 },
  { id: "nba-curry", espnId: 3975, league: "NBA", name: "Stephen Curry", team: "GSW", position: "Guard", pos: "G", opp: "NOP", home: false, next: "@ NOP · 8:00 PM", out: ["Green"], rest: 0 },
  { id: "nba-tatum", espnId: 4065648, league: "NBA", name: "Jayson Tatum", team: "BOS", position: "Forward", pos: "F", opp: "NYK", home: false, next: "@ NYK · 7:30 PM", out: [], rest: 1 },
  { id: "nfl-kelce", espnId: 15847, league: "NFL", name: "Travis Kelce", team: "KC", position: "Tight end", pos: "TE", opp: "BUF", home: true, next: "vs BUF · Sun 4:25 PM", out: [] },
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
    const extra = () => 0.5 + rnd() * 0.25;
    const date = new Date(2026, 11, 7 - i * 2 - (i > 9 ? 1 : 0));
    const win = rnd() > 0.38;
    const by = 1 + Math.round(rnd() * 19);
    return {
      date: date.toISOString().slice(0, 10),
      type: i >= OPPS.length - 3 ? "pre" : "reg",
      opp: label.replace("@", ""),
      home,
      win,
      margin: win ? by : -by,
      min: wobble(base.min, 8),
      pts: wobble(base.pts + (home ? 1 : -1), 18),
      reb: wobble(base.reb, base.reb * 0.9),
      ast: wobble(base.ast, base.ast * 0.9),
      tpm: wobble(base.tpm, 4),
      stl: wobble(base.stl, 2),
      blk: wobble(base.blk, 1.4),
      tov: wobble(base.tov, 3),
      rest: i % 6 === 0 ? 0 : i % 4 === 0 ? 2 : 1,
      // NBA tracking (stats.nba.com via the relay): rebound chances and
      // potential assists for the game.
      chancesFor: extra(),
      potentialFor: 0.42 + rnd() * 0.2,
      without: i % 5 === 2 ? ["Hart"] : i % 7 === 3 ? ["Towns"] : [],
    };
  });
}

// Box scores split rebounds into offensive and defensive; tracking turns the
// rates above into whole numbers of chances.
// Teammates' full names, for the game card (the filters use last names).
export const FULL_NAMES = { Hart: "Josh Hart", Towns: "Karl-Anthony Towns", Green: "Draymond Green" };

// Who sat for each opponent on a given night (box scores: on the roster, not
// in the game). Picked per game below so the card has something to show.
const OPP_OUT = {
  MIA: [{ name: "Tyler Herro", pos: "G" }, { name: "Terry Rozier", pos: "G" }],
  ORL: [{ name: "Paolo Banchero", pos: "F" }, { name: "Jalen Suggs", pos: "G" }],
  PHI: [{ name: "Joel Embiid", pos: "C" }, { name: "Paul George", pos: "F" }],
  CHI: [{ name: "Lonzo Ball", pos: "G" }],
  BOS: [{ name: "Kristaps Porzingis", pos: "C" }, { name: "Jrue Holiday", pos: "G" }],
  TOR: [{ name: "Immanuel Quickley", pos: "G" }],
  IND: [{ name: "Tyrese Haliburton", pos: "G" }],
  CLE: [{ name: "Darius Garland", pos: "G" }],
  MIL: [{ name: "Khris Middleton", pos: "F" }],
  ATL: [{ name: "Trae Young", pos: "G" }],
  DET: [{ name: "Jaden Ivey", pos: "G" }],
  BKN: [{ name: "Cam Thomas", pos: "G" }],
  WAS: [{ name: "Kyle Kuzma", pos: "F" }],
  CHA: [{ name: "LaMelo Ball", pos: "G" }],
};

// Box-score extras for each game (score, shooting, fouls, who sat), from a
// second seeded stream so the stats above stay as they were.
let seed2 = 7;
const rnd2 = () => {
  seed2 = (seed2 * 48271) % 2147483647;
  return seed2 / 2147483647;
};
const finish = (g) => {
  const oreb = Math.round(g.reb * (0.18 + (g.min % 5) * 0.03));
  const { chancesFor, potentialFor, ...rest } = g;
  const us = 100 + Math.round(rnd2() * 26);
  const fga = Math.max(g.tpm * 2, Math.round(g.pts / 1.25 + rnd2() * 3));
  const tpa = Math.max(g.tpm, Math.round(g.tpm * (2.2 + rnd2())));
  const fgm = Math.min(fga, Math.max(g.tpm, Math.round(fga * (0.4 + rnd2() * 0.14))));
  const ftm = Math.max(0, g.pts - 2 * (fgm - g.tpm) - 3 * g.tpm);
  const pool = OPP_OUT[g.opp] || [];
  const oppOut = pool.filter(() => rnd2() > 0.45);
  return {
    ...rest,
    oreb,
    dreb: g.reb - oreb,
    rebChances: Math.max(g.reb, Math.round(g.reb / chancesFor)),
    potAst: Math.max(g.ast, Math.round(g.ast / potentialFor)),
    score: [us, us - g.margin],
    fgm,
    fga,
    tpa,
    ftm,
    fta: ftm + Math.round(rnd2() * 2),
    pf: Math.round(rnd2() * 5),
    oppOut,
  };
};
export const GAME_LOGS = Object.fromEntries(Object.keys(BASE).map((id) => [id, makeLog(id).map(finish)]));

// Same shape as the existing Defense vs position data: per team and
// position, each stat's allowed-per-game and rank (1 = allows the fewest of
// 30) for the season, last 10 and last 5 games.
const dv = (szn, l10, l5) => ({ szn, l10, l5 });
export const DVP = {
  BOS: {
    G: { pts: dv([54.3, 3], [51.8, 2], [49.6, 1]), reb: dv([15.9, 13], [16.4, 16], [17.2, 21]), ast: dv([15.5, 10], [15.1, 8], [16.8, 17]), tpm: dv([7.9, 20], [8.4, 24], [8.9, 26]), stl: dv([3.5, 1], [3.6, 2], [3.2, 1]), blk: dv([1.4, 11], [1.2, 7], [1.5, 13]) },
    F: { pts: dv([41.2, 9], [43.0, 13], [45.1, 18]), reb: dv([17.1, 18], [17.9, 22], [18.4, 25]), ast: dv([7.6, 15], [7.2, 11], [8.1, 19]), tpm: dv([4.1, 7], [4.4, 10], [4.0, 6]), stl: dv([2.6, 9], [2.5, 8], [2.9, 14]), blk: dv([1.9, 20], [2.0, 22], [2.3, 26]) },
    C: { pts: dv([19.4, 12], [20.2, 15], [22.5, 23]), reb: dv([13.2, 19], [13.9, 23], [14.6, 27]), ast: dv([3.6, 16], [3.9, 19], [4.1, 21]), tpm: dv([1.0, 12], [1.1, 14], [1.3, 18]), stl: dv([1.1, 14], [1.0, 10], [1.2, 16]), blk: dv([1.5, 13], [1.7, 18], [1.6, 15]) },
  },
  NYK: {
    F: { pts: dv([44.9, 22], [46.2, 25], [47.0, 27]), reb: dv([18.6, 26], [18.1, 24], [19.2, 28]), ast: dv([8.3, 21], [8.0, 18], [8.9, 24]), tpm: dv([4.9, 19], [5.2, 22], [5.6, 26]), stl: dv([2.9, 17], [3.1, 20], [3.0, 19]), blk: dv([2.2, 24], [2.1, 22], [2.4, 26]) },
  },
  NOP: {
    G: { pts: dv([61.7, 27], [63.1, 29], [64.8, 30]), reb: dv([17.2, 22], [17.6, 24], [18.0, 26]), ast: dv([17.9, 26], [18.4, 28], [18.1, 27]), tpm: dv([9.4, 28], [9.9, 29], [10.2, 30]), stl: dv([4.1, 15], [4.3, 18], [4.6, 22]), blk: dv([1.6, 18], [1.5, 16], [1.4, 12]) },
  },
  LAL: {
    C: { pts: dv([24.8, 26], [25.9, 28], [27.1, 29]), reb: dv([14.9, 28], [15.3, 29], [15.0, 28]), ast: dv([4.6, 24], [4.9, 26], [5.2, 28]), tpm: dv([1.2, 17], [1.4, 21], [1.1, 15]), stl: dv([1.4, 19], [1.3, 17], [1.5, 21]), blk: dv([2.1, 25], [2.3, 27], [2.0, 24]) },
  },
};

// Team ranks, as in the existing league context (teamStats / opportunity):
// offense 1 = scores the most; defense 1 = allows the fewest.
export const TEAM_RANKS = {
  NYK: { off: { pts: [118.4, 6], reb: [45.1, 9], ast: [26.9, 11], tpp: [37.2, 7], pace: [99.1, 21] }, def: { pts: [111.2, 8], reb: [43.0, 6], ast: [24.8, 9], tpp: [35.1, 9], pace: [99.1, 21] } },
  BOS: { off: { pts: [119.9, 3], reb: [44.2, 14], ast: [26.1, 15], tpp: [37.9, 3], pace: [97.4, 27] }, def: { pts: [109.6, 3], reb: [42.1, 4], ast: [23.9, 5], tpp: [34.4, 4], pace: [97.4, 27] } },
  GSW: { off: { pts: [116.0, 12], reb: [44.8, 11], ast: [29.4, 2], tpp: [36.9, 9], pace: [101.2, 8] }, def: { pts: [114.0, 15], reb: [44.6, 17], ast: [26.0, 16], tpp: [36.0, 16], pace: [101.2, 8] } },
  NOP: { off: { pts: [110.3, 26], reb: [43.9, 18], ast: [24.2, 27], tpp: [34.6, 25], pace: [100.4, 12] }, def: { pts: [121.8, 29], reb: [47.2, 27], ast: [28.9, 28], tpp: [38.4, 29], pace: [100.4, 12] } },
  DEN: { off: { pts: [120.5, 2], reb: [46.9, 3], ast: [30.1, 1], tpp: [37.0, 8], pace: [98.6, 23] }, def: { pts: [114.8, 17], reb: [43.9, 11], ast: [25.6, 13], tpp: [36.2, 18], pace: [98.6, 23] } },
  LAL: { off: { pts: [115.1, 15], reb: [43.5, 20], ast: [26.4, 13], tpp: [36.1, 15], pace: [100.0, 14] }, def: { pts: [116.9, 23], reb: [46.4, 26], ast: [27.1, 22], tpp: [36.9, 22], pace: [100.0, 14] } },
};

// Who's out or doubtful, as the existing injury notes give it.
export const INJURIES = {
  NYK: [{ name: "Karl-Anthony Towns", pos: "C", status: "Out", note: "Knee · missed 2 games" }],
  BOS: [
    { name: "Kristaps Porzingis", pos: "C", status: "Out", note: "Ankle · missed 5 games" },
    { name: "Jrue Holiday", pos: "G", status: "Doubtful", note: "Hamstring" },
  ],
  GSW: [{ name: "Draymond Green", pos: "F", status: "Out", note: "Back" }],
  NOP: [],
  DEN: [],
  LAL: [{ name: "Jarred Vanderbilt", pos: "F", status: "Questionable", note: "Foot" }],
};

// Season shooting by zone, as the existing box-score store keeps it:
// [made, attempted] at the rim, in the paint, midrange, each corner three
// and above-the-break threes.
export const SHOTS = {
  "nba-brunson": { ra: [118, 176], paint: [96, 214], mid: [71, 158], c3l: [9, 22], c3r: [12, 28], ab3: [58, 152] },
  "nba-jokic": { ra: [212, 288], paint: [120, 228], mid: [44, 92], c3l: [5, 14], c3r: [6, 15], ab3: [28, 80] },
  "nba-curry": { ra: [62, 96], paint: [38, 92], mid: [41, 92], c3l: [16, 36], c3r: [19, 41], ab3: [131, 318] },
  "nba-tatum": { ra: [104, 152], paint: [62, 141], mid: [58, 134], c3l: [14, 33], c3r: [11, 29], ab3: [72, 196] },
};

// Field-goal % each defense allows in each zone and its rank (1 = lowest %,
// the toughest), as the existing league context's zone defense gives it.
export const ZONE_DEFENSE = {
  BOS: { ra: [61.2, 6], paint: [41.8, 10], mid: [41.9, 19], c3l: [36.8, 11], c3r: [34.9, 5], ab3: [34.2, 4] },
  NYK: { ra: [66.4, 22], paint: [44.9, 24], mid: [42.4, 22], c3l: [39.6, 23], c3r: [40.1, 25], ab3: [36.9, 21] },
  NOP: { ra: [68.9, 28], paint: [46.1, 27], mid: [44.0, 27], c3l: [41.8, 28], c3r: [40.6, 26], ab3: [38.1, 27] },
  LAL: { ra: [67.8, 26], paint: [45.3, 25], mid: [40.2, 12], c3l: [38.4, 18], c3r: [37.0, 15], ab3: [36.4, 19] },
};

// League field-goal % by zone (league context `leagueZones`).
export const LEAGUE_ZONES = { ra: 65.4, paint: 43.8, mid: 42.0, c3l: 38.6, c3r: 38.4, ab3: 36.1 };
export const LEAGUE_PACE = 99.6;

// Usage rate (box scores: shots, trips to the line and turnovers per team
// play while he's on the floor; context.usage_rate), season and last 5.
export const USAGE = {
  "nba-brunson": { season: 31.4, l5: 33.1 },
  "nba-jokic": { season: 29.6, l5: 28.8 },
  "nba-curry": { season: 30.2, l5: 31.5 },
  "nba-tatum": { season: 29.1, l5: 28.4 },
};

// Starters at each position who faced each team this season, newest first,
// in the shape the existing code gives: context.position_log (the team's
// games one at a time, the opponents at that position with minutes and
// stats, kept to those who started: the box score's starter flag) joined
// with line_archive (the last standard PrizePicks line before each game,
// "player|stat" by game day; missing on days the site wasn't running).
// Placeholder starting lineups (two guards, two forwards, a center).
const LINEUPS = {
  ATL: { G: ["Trae Young", "Dyson Daniels"], F: ["Jalen Johnson", "Zaccharie Risacher"], C: ["Onyeka Okongwu"] },
  PHI: { G: ["Tyrese Maxey", "VJ Edgecombe"], F: ["Paul George", "Kelly Oubre Jr."], C: ["Joel Embiid"] },
  NYK: { G: ["Jalen Brunson", "Josh Hart"], F: ["Mikal Bridges", "OG Anunoby"], C: ["Karl-Anthony Towns"] },
  CLE: { G: ["Darius Garland", "Donovan Mitchell"], F: ["Evan Mobley", "De'Andre Hunter"], C: ["Jarrett Allen"] },
  DET: { G: ["Cade Cunningham", "Jaden Ivey"], F: ["Ausar Thompson", "Tobias Harris"], C: ["Jalen Duren"] },
  CHA: { G: ["LaMelo Ball", "Kon Knueppel"], F: ["Brandon Miller", "Miles Bridges"], C: ["Moussa Diabate"] },
  MIL: { G: ["Kevin Porter Jr.", "Ryan Rollins"], F: ["Giannis Antetokounmpo", "Kyle Kuzma"], C: ["Myles Turner"] },
  CHI: { G: ["Josh Giddey", "Coby White"], F: ["Matas Buzelis", "Patrick Williams"], C: ["Nikola Vucevic"] },
  ORL: { G: ["Jalen Suggs", "Desmond Bane"], F: ["Paolo Banchero", "Franz Wagner"], C: ["Wendell Carter Jr."] },
  MIA: { G: ["Tyler Herro", "Davion Mitchell"], F: ["Andrew Wiggins", "Norman Powell"], C: ["Bam Adebayo"] },
  TOR: { G: ["Immanuel Quickley", "RJ Barrett"], F: ["Scottie Barnes", "Brandon Ingram"], C: ["Jakob Poeltl"] },
  BOS: { G: ["Derrick White", "Payton Pritchard"], F: ["Jaylen Brown", "Jayson Tatum"], C: ["Neemias Queta"] },
  LAL: { G: ["Luka Doncic", "Austin Reaves"], F: ["LeBron James", "Rui Hachimura"], C: ["Deandre Ayton"] },
  GSW: { G: ["Stephen Curry", "Brandin Podziemski"], F: ["Jimmy Butler", "Draymond Green"], C: ["Quinten Post"] },
  DEN: { G: ["Jamal Murray", "Christian Braun"], F: ["Aaron Gordon", "Cameron Johnson"], C: ["Nikola Jokic"] },
  NOP: { G: ["Jordan Poole", "Dejounte Murray"], F: ["Zion Williamson", "Trey Murphy III"], C: ["Yves Missi"] },
};
const PER_GAME = { G: 2, F: 2, C: 1 };
const POS_BASE = {
  G: { min: 34, pts: 21, reb: 4.2, ast: 6.2, tpm: 2.6, stl: 1.1, blk: 0.3, tov: 2.6 },
  F: { min: 33, pts: 19, reb: 7, ast: 3.6, tpm: 1.8, stl: 1, blk: 0.7, tov: 2.1 },
  C: { min: 31, pts: 16, reb: 10.5, ast: 3, tpm: 0.7, stl: 0.8, blk: 1.4, tov: 2 },
};
let seed3 = 23;
const rnd3 = () => {
  seed3 = (seed3 * 69621) % 2147483647;
  return seed3 / 2147483647;
};
const halfLine = (x) => Math.max(0.5, Math.floor(x) + 0.5);
function startersFor(team, pos) {
  const faced = Object.keys(LINEUPS).filter((t) => t !== team);
  const games = [];
  for (let i = 0; i < 13; i++) {
    const date = new Date(2026, 11, 6 - Math.round(i * 2.6));
    const oppTeam = faced[(i * 5 + team.length) % faced.length];
    const home = rnd3() > 0.5; // home for the team they faced
    const archived = rnd3() > 0.12;
    for (const name of LINEUPS[oppTeam][pos]) {
      const b = POS_BASE[pos];
      const form = 0.8 + rnd3() * 0.45;
      const avgOf = (k) => b[k] * form;
      const play = (k, spread) => Math.max(0, Math.round(avgOf(k) + (rnd3() - 0.45) * spread));
      const row = { date: date.toISOString().slice(0, 10), name, team: oppTeam, atTeam: !home, started: true, min: play("min", 10) };
      for (const [k, sp] of [["pts", 16], ["reb", 7], ["ast", 6], ["tpm", 4], ["stl", 2], ["blk", 2], ["tov", 3]]) row[k] = play(k, sp);
      row.lines = archived
        ? {
            pts: halfLine(avgOf("pts")), reb: halfLine(avgOf("reb")), ast: halfLine(avgOf("ast")), tpm: halfLine(avgOf("tpm") - 0.3),
            stl: 0.5, blk: 0.5, tov: halfLine(avgOf("tov") - 0.4),
            pra: halfLine(avgOf("pts") + avgOf("reb") + avgOf("ast")), pr: halfLine(avgOf("pts") + avgOf("reb")),
            pa: halfLine(avgOf("pts") + avgOf("ast")), ra: halfLine(avgOf("reb") + avgOf("ast")),
          }
        : null;
      games.push(row);
    }
  }
  return games;
}
export const STARTERS_VS = Object.fromEntries(
  ["BOS", "NYK", "NOP", "LAL", "DEN", "GSW"].map((team) => [team, Object.fromEntries(["G", "F", "C"].map((pos) => [pos, startersFor(team, pos)]))]),
);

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
