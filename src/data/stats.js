// Stat names and how combos add up; same keys as the existing data code.
export const NBA_STATS = [
  { key: "pts", label: "Points", short: "PTS" },
  { key: "reb", label: "Rebounds", short: "REB" },
  { key: "ast", label: "Assists", short: "AST" },
  { key: "tpm", label: "3-Pointers", short: "3PM" },
  { key: "pra", label: "Pts+Reb+Ast", short: "PRA", parts: ["pts", "reb", "ast"] },
  { key: "pr", label: "Pts+Reb", short: "PR", parts: ["pts", "reb"] },
  { key: "pa", label: "Pts+Ast", short: "PA", parts: ["pts", "ast"] },
  { key: "ra", label: "Reb+Ast", short: "RA", parts: ["reb", "ast"] },
  { key: "stl", label: "Steals", short: "STL" },
  { key: "blk", label: "Blocks", short: "BLK" },
  { key: "tov", label: "Turnovers", short: "TO" },
  { key: "tpa", label: "3-Point Attempts", short: "3PA", research: true },
  { key: "fantasy", label: "Fantasy Score", short: "Fantasy", research: true },
  { key: "h1pts", label: "1st Half Points", short: "1H PTS", period: true, research: true },
  { key: "h1pra", label: "1st Half PRA", short: "1H PRA", period: true, research: true },
  { key: "q1pts", label: "1st Quarter Points", short: "1Q PTS", period: true, research: true },
  { key: "q1reb", label: "1st Quarter Rebounds", short: "1Q REB", period: true, research: true },
  { key: "q1ast", label: "1st Quarter Assists", short: "1Q AST", period: true, research: true },
  { key: "fgm", label: "Field Goals Made", short: "FGM", research: true },
  { key: "fga", label: "Field Goal Attempts", short: "FGA", research: true },
  { key: "ftm", label: "Free Throws Made", short: "FTM", research: true },
  { key: "fta", label: "Free Throw Attempts", short: "FTA", research: true },
];

// Parts drawn inside a bar: a combo's stats, or a rebound's offensive and
// defensive split.
const SPLITS = { reb: [{ key: "oreb", short: "OREB" }, { key: "dreb", short: "DREB" }] };
export const barParts = (key) => SPLITS[key] || (statByKey(key).parts || []).map((part) => ({ key: part, short: statByKey(part).short }));

// What tracking counts behind a stat: the chances the player had.
export const POTENTIALS = {
  reb: { key: "rebChances", label: "Rebound chances", short: "chances" },
  ast: { key: "potAst", label: "Potential assists", short: "potential" },
};

export const statByKey = (key) => NBA_STATS.find((s) => s.key === key) || { key, label: key, short: key.toUpperCase() };
export const partsOf = (key) => statByKey(key).parts || [key];
export const valueOf = (game, key) => partsOf(key).reduce((sum, part) => sum + (game[part] ?? 0), 0);

export function fantasyScore(g) {
  if (![g.pts,g.reb,g.ast,g.stl,g.blk,g.tov].every(Number.isFinite)) return null;
  return (10*g.pts + 12*g.reb + 15*g.ast + 30*(g.stl+g.blk) - 10*g.tov) / 10;
}
