import { valueOf } from "@/data/stats";

// Tonight's context for a prop, from real data only (owner, Dec 12):
// - teammate out: a teammate ruled out tonight, and how this player did
//   against tonight's line in the games that teammate missed (the game
//   log's "without" names; at least MIN_GAMES of them, this season first);
// - minutes up: his last 5 games' minutes against his season average, shown
//   only when they rose by MIN_RISE or more (never as a reason to fade);
// - rest: his team's days off before tonight (0 = back-to-back), or null
//   when the schedule doesn't say.
export const MIN_GAMES = 3;
export const MIN_RISE = 3;

const avgOf = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;

export function teammateOut(games, out, stat, line) {
  let best = null;
  for (const name of out || []) {
    const season = games.filter((g) => g.current !== false && g.without?.includes(name));
    const sample = season.length >= MIN_GAMES ? season : games.filter((g) => g.without?.includes(name));
    if (sample.length < MIN_GAMES) continue;
    const values = sample.map((g) => valueOf(g, stat));
    const found = { name, games: sample.length, hits: values.filter((v) => v > line).length, avg: avgOf(values), season: sample === season };
    if (!best || found.games > best.games) best = found;
  }
  return best;
}

export function minutesTrend(games) {
  const played = games.filter((g) => g.type !== "pre" && Number.isFinite(g.min) && g.min > 0);
  const season = played.filter((g) => g.current !== false);
  if (season.length < 8) return null;
  const l5 = avgOf(played.slice(0, 5).map((g) => g.min));
  const all = avgOf(season.map((g) => g.min));
  return l5 - all >= MIN_RISE ? { l5, season: all } : null;
}

export function tonightContext({ games, out, stat, line, rest }) {
  return {
    teammate: teammateOut(games, out, stat, line),
    minutes: minutesTrend(games),
    rest: Number.isFinite(rest) ? rest : null,
  };
}

export const restLabel = (rest) => (rest == null ? null : rest === 0 ? "Back-to-back" : rest >= 3 ? "3+ days rest" : `${rest} day${rest === 1 ? "" : "s"} rest`);
export const lastName = (name) => String(name || "").split(" ").slice(1).join(" ") || name;

// A saved pick's result: the game on the saved date (game dates are US
// Eastern, UTC-5, like the data server's), its value against the saved line.
export const easternDate = (iso) => new Date(new Date(iso).getTime() - 5 * 3600e3).toISOString().slice(0, 10);
export function savedResult(entry, games, value = valueOf) {
  if (!entry.startsAt || new Date(entry.startsAt) > new Date()) return null;
  const day = easternDate(entry.startsAt);
  const game = games.find((g) => g.date === day);
  if (!game) return { status: "pending" };
  const v = value(game, entry.stat);
  if (!Number.isFinite(v)) return { status: "pending" };
  return { status: v > entry.line ? "hit" : v < entry.line ? "miss" : "push", value: v, game };
}
