// Where Kova gets its data: the data server's /api/kova (the old site's
// code on Render, reached through this site's own address by the Worker in
// src/worker.js). Pages load what they need with the hooks below (each
// gives { status: "loading" | "ready" | "error", retry }), then read it with
// the plain functions, which answer from what has been loaded.
// SAMPLE is false: every number shown is real. Anything without a real
// source yet (NFL, rebound chances and potential assists per game) shows an
// empty state instead.
import { useEffect, useSyncExternalStore } from "react";

export const SAMPLE = false;
const BASE = import.meta.env.VITE_DATA_URL || "/api/kova";

// ------------------------------------------------------------ the store

const store = new Map(); // key -> { status, data, error, at }
const listeners = new Set();
let version = 0;
const emit = () => {
  version += 1;
  listeners.forEach((fn) => fn());
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
// How long a load stays fresh before a page asks again (ms).
const FRESH = { league: 5 * 60e3, player: 5 * 60e3, starters: 15 * 60e3, depth: 15 * 60e3, trends: 5 * 60e3 };

// Keep a bounded copy of recent public answers across reloads. Only use
// copies inside the normal freshness window, and refresh them on opening.
const SAVED = `kova_data_v2:${BASE}:`;
const MAX_SAVED = 24;
function saved(key, kind) {
  try {
    const hit = JSON.parse(localStorage.getItem(SAVED + key));
    const age = Date.now() - hit?.at;
    if (hit?.data && age >= 0 && age < FRESH[kind]) return hit;
    localStorage.removeItem(SAVED + key);
  } catch { /* storage unavailable or damaged: load normally */ }
  return null;
}
function remember(key, data) {
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(SAVED));
    const oldest = keys.filter((k) => k !== SAVED + key)
      .sort((a, b) => (JSON.parse(localStorage.getItem(a))?.at || 0) - (JSON.parse(localStorage.getItem(b))?.at || 0));
    while (oldest.length >= MAX_SAVED) localStorage.removeItem(oldest.shift());
    localStorage.setItem(SAVED + key, JSON.stringify({ data, at: Date.now() }));
  } catch { /* full or disabled storage must never block a page */ }
}

// The edge can wait up to 28 seconds on a cold upstream. Give it time to
// answer, then retry transient errors without overlapping the first fetch.
const TIMEOUT = 30e3;
async function tryJson(query, ms) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    const schema = query === "resource=league" ? "matchup-market-v1" : query.startsWith("resource=player&") ? "full-games-v2" : query.startsWith("resource=starters&") ? "starters-confirmed-v1" : "slots-v1";
    const res = await fetch(`${BASE}?${query}&schema=${schema}`, { headers: { Accept: "application/json" }, signal: stop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
async function getJson(query) {
  try {
    return await tryJson(query, TIMEOUT);
  } catch {
    await new Promise((r) => setTimeout(r, 800));
    return tryJson(query, TIMEOUT);
  }
}

function load(key, query, kind, force = false) {
  const now = Date.now();
  let hit = store.get(key);
  if (hit?.loading || (!force && hit && (hit.status === "loading" || (hit.status === "ready" && now - hit.at < FRESH[kind])))) return;
  if (!hit) {
    const recent = saved(key, kind);
    if (recent) hit = { ...recent, status: "ready" };
  }
  store.set(key, { ...(hit || {}), status: hit?.data ? "ready" : "loading", loading: true });
  emit();
  getJson(query)
    .then((data) => {
      store.set(key, { status: "ready", data, at: Date.now() });
      remember(key, data);
    })
    .catch((error) => store.set(key, hit?.data ? { ...hit, loading: false } : { status: "error", error, at: Date.now() }))
    .finally(emit);
}

const peek = (key) => store.get(key)?.data;

function useResource(key, query, kind) {
  const hit = useSyncExternalStore(subscribe, () => store.get(key));
  useEffect(() => {
    if (key) load(key, query, kind);
  }, [key, query, kind]);
  if (!key) return { status: "idle", retry: () => {} };
  return { status: hit?.status || "loading", retry: () => load(key, query, kind, true) };
}

export function useLeague() {
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") load("league", "resource=league", "league"); };
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, FRESH.league);
    return () => { document.removeEventListener("visibilitychange", refresh); clearInterval(timer); };
  }, []);
  return useResource("league", "resource=league", "league");
}
const playerQuery = (id) => `resource=player&id=${encodeURIComponent(id || "")}`;
export const usePlayer = (id) => useResource(id ? `player:${id}` : null, playerQuery(id), "player");
export const prefetchPlayer = (id) => load(`player:${id}`, playerQuery(id), "player");
export function useDepth(team) {
  useEffect(() => {
    if (!team) return;
    const refresh = () => { if (document.visibilityState === "visible") load(`depth:${team}`, `resource=depth&team=${encodeURIComponent(team)}`, "depth"); };
    document.addEventListener("visibilitychange",refresh);
    const timer=setInterval(refresh,FRESH.depth);
    return () => {document.removeEventListener("visibilitychange",refresh);clearInterval(timer);};
  },[team]);
  return useResource(team ? `depth:${team}` : null, `resource=depth&team=${encodeURIComponent(team || "")}`, "depth");
}
export const depthChart = (team) => peek(`depth:${team}`) || null;
export const useStarters = (team) => useResource(team ? `starters:${team}` : null, `resource=starters&team=${encodeURIComponent(team || "")}`, "starters");
const TREND_KEY = "trends:board-v5";
const TREND_QUERY = "resource=trends&scan=board-v5";
export function useTrends() {
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load(TREND_KEY, TREND_QUERY, "trends", Boolean(peek(TREND_KEY)) && peek(TREND_KEY)?.complete !== true);
    }, 30e3);
    return () => clearInterval(timer);
  }, []);
  return useResource(TREND_KEY, TREND_QUERY, "trends");
}
export const trendCoverage = () => { const data = peek(TREND_KEY); return data && { complete: data.complete, checked: data.players, total: data.asked, updated: data.fetchedAt }; };
export const trendProfile = (id) => peek(TREND_KEY)?.profiles?.[id];
// Starts a load without reading it (so two loads can go out together).
export const prefetchTrends = () => load(TREND_KEY, TREND_QUERY, "trends");
// Loads several players' games (the Trends list's scores), a few at a time.
export function usePlayers(ids) {
  useSyncExternalStore(subscribe, () => version);
  const joined = ids.join(",");
  useEffect(() => {
    let stop = false;
    const queue = joined ? joined.split(",") : [];
    const next = () => {
      if (stop || !queue.length) return;
      const id = queue.shift();
      if (store.get(`player:${id}`)?.status === "ready") return next();
      prefetchPlayer(id);
      const wait = () => (stop || store.get(`player:${id}`)?.status !== "loading" ? next() : setTimeout(wait, 120));
      wait();
    };
    for (let i = 0; i < 4; i++) next();
    return () => {
      stop = true;
    };
  }, [joined]);
}

// ------------------------------------------------------------ reading it

const league = () => peek("league") || {};
const STATUS_OUT = /^(out|doubtful|suspension|suspended)$/i;

const clock = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
function dayLabel(iso) {
  const when = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (when.toDateString() === today.toDateString()) return clock(iso);
  if (when.toDateString() === tomorrow.toDateString()) return `Tomorrow ${clock(iso)}`;
  return `${when.toLocaleDateString("en-US", { weekday: "short" })} ${clock(iso)}`;
}

// Each team's next game in the list (today or tomorrow).
function gameOf(team) {
  return (league().games || []).find((g) => g.state !== "post" && (g.home.team === team || g.away.team === team)) || null;
}

const people = new Map();
let peopleFrom = null;
function decorate(p) {
  const game = gameOf(p.team);
  const home = game ? game.home.team === p.team : false;
  const opp = game ? (home ? game.away.team : game.home.team) : null;
  const out = (league().injuries?.[p.team] || []).filter((i) => STATUS_OUT.test(i.status) && i.name !== p.name).map((i) => i.name);
  return {
    ...p,
    espnId: p.id,
    league: "NBA",
    opp,
    home,
    startsAt: game?.startsAt || null,
    next: game ? `${home ? "vs" : "@"} ${opp} · ${dayLabel(game.startsAt)}` : "No game today",
    out,
    rest: league().rest?.[p.team] ?? 1,
  };
}
function roster() {
  const data = peek("league");
  if (data !== peopleFrom) {
    people.clear();
    for (const p of data?.players || []) people.set(p.id, decorate(p));
    peopleFrom = data;
  }
  return people;
}

export const players = (lg) => (lg && lg !== "NBA" ? [] : [...roster().values()]);
export const player = (id) => roster().get(String(id)) || null;
export const playersTonight = () => players("NBA").filter((p) => p.opp);
export const games = () => league().games || [];
// His team's days off before its next game (0 = back-to-back); null when
// the schedule doesn't say (never a guessed default).
export const restDays = (team) => { const v = league().rest?.[team]; return Number.isFinite(v) ? v : null; };
export function playerStatus(p) {
  const reports = league().injuries?.[p.team];
  const found = reports?.find((row) => String(row.id) === String(p.id) || row.name === p.name);
  return { label: found?.status || (reports ? "Not on injury list" : "Report unavailable"), note: found?.note || "", fetchedAt: league().fetchedAt || null, listed: Boolean(found) };
}
export const listedPosition = (p) => league().listedPositions?.[p.id] ?? null;
export const positionLabel = (pos) => pos === "DC" ? "C" : pos;
export const hasConfirmedStarterDefense = () => league().defensePositionSource === "nba-confirmed-starters";
export function defensePosition(p, stat) {
  const slot = listedPosition(p);
  const team = league().similarityTeams?.[p.opp];
  return slot && team?.coverage?.[slot] >= 10 && team.defenseRanks?.[slot]?.[stat] != null ? slot : p.pos;
}
export const positionCoverage = (team, pos, window = "szn") => {
  const entry = league().similarityTeams?.[team];
  return window === "szn" ? entry?.coverage?.[pos] : entry?.starterWindows?.[window]?.coverage;
};
export function similarityTarget(p, stat) {
  const teams = league().similarityTeams || {};
  const theirs = teams[p.opp];
  const pos = defensePosition(p, stat);
  return {
    pace: theirs?.paceRank ?? null,
    defense: theirs?.defenseRanks?.[pos]?.[stat] ?? null,
    pos, stat,
  };
}
export function defenseSummary(p, stats) {
  const parts = (stat) => ({ pra: ["pts", "reb", "ast"], pr: ["pts", "reb"], pa: ["pts", "ast"], ra: ["reb", "ast"] })[stat] || [stat];
  return stats.map((stat) => {
    const pos = defensePosition(p, stat);
    if (pos !== p.pos) {
      const team = league().similarityTeams[p.opp];
      return { stat, value: team.defense[pos][stat], rank: team.defenseRanks[pos][stat], teams: Object.values(league().similarityTeams).filter(row => row.defenseRanks?.[pos]?.[stat] != null).length, starters: hasConfirmedStarterDefense() };
    }
    const totals = Object.entries(league().dvp || {}).map(([team, positions]) => {
      const values = parts(stat).map((key) => positions[p.pos]?.[key]?.szn?.[0]);
      return { team, value: values.every((value) => value != null) ? values.reduce((a, b) => a + b, 0) : null };
    }).filter((row) => row.value != null);
    const found = totals.find((row) => row.team === p.opp);
    return { stat, value: found?.value ?? null, rank: found ? 1 + totals.filter((row) => row.value > found.value).length : null, teams: totals.length };
  });
}
export function watchToday(now = new Date()) {
  const data = league();
  const list = new Map();
  for (const game of data.games || []) {
    if (game.state === "post" || new Date(game.startsAt).toDateString() !== now.toDateString()) continue;
    for (const [side, opponent] of [[game.away, game.home], [game.home, game.away]]) {
      const injuries = data.injuries?.[side.team] || [];
      for (const [id, stats] of Object.entries(data.teamLeaders?.[side.team] || {})) {
        const p = player(id);
        if (!p || list.has(id) || injuries.some(i => (String(i.id) === id || i.name === p.name) && STATUS_OUT.test(i.status))) continue;
        const labels = stats.map(stat => ({ pts: "points", ast: "assists" })[stat]).filter(Boolean);
        if (labels.length) list.set(id, { ...p, lead: labels.join(" & ") + " leader", next: (side === game.away ? "@ " : "vs ") + opponent.team + " · " + clock(game.startsAt) });
      }
    }
  }
  return [...list.values()];
}
export const trendInputs = (id) => ({ league: peek("league"), player: peek(`player:${id}`) });
export const gameLog = (id) => peek(`player:${id}`)?.games || [];
export const playerLoadState = (id) => store.get(`player:${id}`)?.status || "idle";
export function matchup(team, pos) {
  if (!["PG", "SG", "SF", "PF", "DC"].includes(pos)) return league().dvp?.[team]?.[pos] || null;
  const data = league().similarityTeams?.[team];
  const ranks = data?.defenseRanks?.[pos];
  if (!ranks || positionCoverage(team, pos) < 10) return null;
  return Object.fromEntries(Object.keys(ranks).map(stat => [stat, Object.fromEntries(["szn", "l10", "l5"].map(window => {
    const entry = window === "szn" ? data : data.starterWindows?.[window];
    const rank = entry?.defenseRanks?.[pos]?.[stat];
    return [window, rank == null ? [null, null] : [entry.defense[pos][stat], 31 - rank]];
  }))]));
}
export function matchupLeagueAverage(pos, stat, window) {
  const exact = ["PG", "SG", "SF", "PF", "DC"].includes(pos);
  const values = exact
    ? Object.values(league().similarityTeams || {}).map(team =>
      (window === "szn" ? team : team.starterWindows?.[window])?.defense?.[pos]?.[stat])
    : Object.values(league().dvp || {}).map(team => team[pos]?.[stat]?.[window]?.[0]);
  const measured = values.filter(Number.isFinite);
  return measured.length === 30 ? measured.reduce((total, value) => total + value, 0) / measured.length : null;
}
export const positionsFor = (team) => [...["G", "F", "C"].filter(pos => league().dvp?.[team]?.[pos]), ...["PG", "SG", "SF", "PF", "DC"]];
export const teamRanks = (abbr) => league().teamRanks?.[abbr] || null;
export const injuries = (abbr) => league().injuries?.[abbr] || [];
export const injuriesKnown = (abbr) => Boolean(league().injuries?.[abbr]);
export const shots = (id) => peek(`player:${id}`)?.shots || null;
export const zoneDefense = (abbr) => league().zoneDefense?.[abbr] || null;
export const leagueZones = () => league().leagueZones || {};
export const leaguePace = () => league().leaguePace || 100;
export const usage = (id) => peek(`player:${id}`)?.usage || null;
export const fullName = (name) => name;
export const startersVs = (team, pos) => peek(`starters:${team}`)?.positions?.[pos] || [];
export const team = (abbr) => league().teams?.[abbr] || { name: abbr || "", color: "#2b2d35" };

// With no PrizePicks line tonight, the line starts at his last-10 average,
// rounded to the half point.
export function defaultLine(stat, id) {
  const games = gameLog(id).slice(0, 10);
  if (!games.length) return 0.5;
  const parts = { pra: ["pts", "reb", "ast"], pr: ["pts", "reb"], pa: ["pts", "ast"], ra: ["reb", "ast"] }[stat] || [stat];
  const avg = games.reduce((n, g) => n + parts.reduce((m, k) => m + (g[k] ?? 0), 0), 0) / games.length;
  return Math.max(0.5, Math.floor(avg) + 0.5);
}

function ago(iso) {
  if (!iso) return "not yet";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hr ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// PrizePicks for one player and stat: the standard line with its goblins
// and demons (prizepicks_export_core's board) and the standard line's moves
// (line_moves), newest first. Null with no standard line tonight.
export function prizepicks(id, stat) {
  const entry = peek(`player:${id}`)?.prizepicks?.[stat];
  if (!entry || entry.standard == null) return null;
  return {
    standard: entry.standard,
    goblins: entry.goblins || [],
    demons: entry.demons || [],
    opened: entry.opened ?? entry.standard,
    moves: (entry.moves || []).map((m) => ({ at: clock(m.at), from: m.from, to: m.to })),
    posted: null,
    checked: ago(entry.checked),
  };
}

export const trends = (lg) => (lg && lg !== "NBA" ? [] : (peek(TREND_KEY)?.rows || []).filter(
  (row) => (!row.startsAt || Date.parse(row.startsAt) > Date.now()) && player(row.id),
));
export function moneylines(lg) {
  if (lg && lg !== "NBA") return [];
  return (league().games || [])
    .filter((g) => g.state !== "post")
    .map((g) => {
      const chance = (side) => (side.chance != null ? side.chance / 100 : null);
      return {
        id: g.id,
        league: "NBA",
        time: g.state === "in" ? "Live" : dayLabel(g.startsAt),
        away: { ...g.away, chance: chance(g.away) },
        home: { ...g.home, chance: chance(g.home) },
      };
    });
}
