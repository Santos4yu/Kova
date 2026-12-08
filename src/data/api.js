// Where Kova gets its data. For now these answer from sample.js; when the
// existing data code is connected they call it instead, with the same shapes.
import { DEFAULT_LINES, DVP, GAME_LOGS, INJURIES, MONEYLINES, PLAYERS, SHOTS, TEAM_RANKS, TEAMS, TRENDS, ZONE_DEFENSE } from "./sample";

export const players = (league) => PLAYERS.filter((p) => !league || p.league === league);
export const player = (id) => PLAYERS.find((p) => p.id === id);
export const gameLog = (id) => GAME_LOGS[id] || [];
export const matchup = (team, pos) => DVP[team]?.[pos] || null;
export const positionsFor = (team) => Object.keys(DVP[team] || {});
export const teamRanks = (abbr) => TEAM_RANKS[abbr] || null;
export const injuries = (abbr) => INJURIES[abbr] || [];
export const shots = (id) => SHOTS[id] || null;
export const zoneDefense = (abbr) => ZONE_DEFENSE[abbr] || null;
export const team = (abbr) => TEAMS[abbr] || { name: abbr, color: "#2b2d35" };
export const defaultLine = (stat) => DEFAULT_LINES[stat] ?? 0.5;
export const trends = (league) => TRENDS.filter((t) => !league || t.league === league);
export const moneylines = (league) => MONEYLINES.filter((g) => !league || g.league === league);
