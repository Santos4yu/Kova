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
];

export const statByKey = (key) => NBA_STATS.find((s) => s.key === key) || { key, label: key, short: key.toUpperCase() };
export const partsOf = (key) => statByKey(key).parts || [key];
export const valueOf = (game, key) => partsOf(key).reduce((sum, part) => sum + (game[part] ?? 0), 0);
