// Where Kova gets its data. For now these answer from sample.js; when the
// existing data code is connected they call it instead, with the same shapes.
// While SAMPLE is true the site shows a "sample numbers" line at the top.
export const SAMPLE = true;
import { DEFAULT_LINES, DVP, FULL_NAMES, GAME_LOGS, INJURIES, LEAGUE_PACE, LEAGUE_ZONES, MONEYLINES, PLAYERS, SHOTS, STARTERS_VS, TEAM_RANKS, TEAMS, TRENDS, USAGE, ZONE_DEFENSE } from "./sample";

export const players = (league) => PLAYERS.filter((p) => !league || p.league === league);
export const player = (id) => PLAYERS.find((p) => p.id === id);
export const gameLog = (id) => GAME_LOGS[id] || [];
export const matchup = (team, pos) => DVP[team]?.[pos] || null;
export const positionsFor = (team) => Object.keys(DVP[team] || {});
export const teamRanks = (abbr) => TEAM_RANKS[abbr] || null;
export const injuries = (abbr) => INJURIES[abbr] || [];
export const shots = (id) => SHOTS[id] || null;
export const zoneDefense = (abbr) => ZONE_DEFENSE[abbr] || null;
export const leagueZones = () => LEAGUE_ZONES;
export const leaguePace = () => LEAGUE_PACE;
export const usage = (id) => USAGE[id] || null;
export const fullName = (short) => FULL_NAMES[short] || short;
export const startersVs = (team, pos) => STARTERS_VS[team]?.[pos] || [];
export const team = (abbr) => TEAMS[abbr] || { name: abbr, color: "#2b2d35" };
export const defaultLine = (stat) => DEFAULT_LINES[stat] ?? 0.5;
// PrizePicks for one player and stat, in the shapes the existing code gives:
// prizepicks_export_core's board (the standard line and its goblin / demon
// alternates) and line_moves.player_moves (the standard line's moves today,
// newest first). Placeholder numbers built around his season average.
const half = (x) => Math.max(0.5, Math.floor(x) + 0.5);
export function prizepicks(id, stat) {
  const log = gameLog(id);
  if (!log.length) return null;
  const parts = { pra: ["pts", "reb", "ast"], pr: ["pts", "reb"], pa: ["pts", "ast"], ra: ["reb", "ast"] }[stat] || [stat];
  const avg = log.reduce((n, g) => n + parts.reduce((m, k) => m + (g[k] ?? 0), 0), 0) / log.length;
  const standard = half(avg);
  const step = Math.max(1, Math.round(standard * 0.08));
  const goblins = [standard - step, standard - 2 * step].filter((x) => x >= 0.5);
  const demons = [standard + step, standard + 2 * step];
  const seed = (id.length + stat.length + 1) % 3;
  const opened = Math.max(0.5, seed === 0 ? standard - 1 : seed === 1 ? standard + 1 : standard);
  const mid = (opened + standard) / 2;
  const moves =
    opened === standard
      ? []
      : [
          { at: "1:42 PM", from: mid, to: standard },
          { at: "10:18 AM", from: opened, to: mid },
        ];
  return { standard, goblins, demons, opened, moves, posted: "9:05 AM", checked: "3 min ago" };
}

export const trends = (league) => TRENDS.filter((t) => !league || t.league === league);
export const moneylines = (league) => MONEYLINES.filter((g) => !league || g.league === league);
