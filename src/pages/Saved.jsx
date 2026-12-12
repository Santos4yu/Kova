import { Bookmark, Trash2 } from "lucide-react";
import { useState } from "react";
import { useSaved, removeSaved } from "@/lib/saved-props";
import * as api from "@/data/api";
import { fantasyScore, partsOf, statByKey } from "@/data/stats";
import { savedResult } from "@/lib/trend-context";

// A saved stat's real value in a finished game; NaN when the box score
// doesn't carry it (first-half / first-quarter stats aren't in the log).
const resultValue = (g, stat) => {
  if (statByKey(stat).period) return NaN;
  if (stat === "fantasy") return fantasyScore(g) ?? NaN;
  const parts = partsOf(stat);
  return parts.every((k) => Number.isFinite(g[k])) ? parts.reduce((sum, k) => sum + g[k], 0) : NaN;
};
const BANDS = [{ label: "Score 80+", min: 80 }, { label: "Score 62-79", min: 62 }, { label: "Score under 62", min: 0 }];
const pct = (r) => (r.hit + r.miss ? Math.round((r.hit / (r.hit + r.miss)) * 100) : null);
const tally = (rows) => rows.reduce((t, r) => ({ ...t, [r.result.status]: (t[r.result.status] || 0) + 1 }), { hit: 0, miss: 0, push: 0 });
const recordText = (r) => `${r.hit}–${r.miss}${r.push ? `–${r.push}` : ""}`;

function Record({ saved }) {
  const done = saved.map((entry) => ({ entry, result: savedResult(entry, api.gameLog(entry.id), resultValue) }))
    .filter((r) => r.result && r.result.status !== "pending");
  if (!done.length) return null;
  const week = Date.now() - 7 * 864e5;
  const all = tally(done);
  const recent = tally(done.filter((r) => new Date(r.entry.startsAt).getTime() >= week));
  const bands = BANDS.map((band, i) => {
    const rows = done.filter((r) => Number.isFinite(r.entry.score) && r.entry.score >= band.min && (i === 0 || r.entry.score < BANDS[i - 1].min));
    return { ...band, rows: rows.length, ...tally(rows) };
  }).filter((b) => b.rows);
  return (
    <section className="glass panel saved-record" aria-label="Your saved picks record">
      <div className="saved-record-main">
        <span>Your record</span>
        <strong>{recordText(all)}</strong>
        <small>{pct(all) != null ? `${pct(all)}% hit` : "Pushes only"} · {done.length} finished</small>
      </div>
      <div className="saved-record-main">
        <span>Last 7 days</span>
        <strong>{recordText(recent)}</strong>
        <small>{pct(recent) != null ? `${pct(recent)}% hit` : "No finished picks"}</small>
      </div>
      {bands.length ? <div className="saved-bands" aria-label="Record by Kova score when saved">
        {bands.map((b) => <span key={b.label}><em>{b.label}</em><b>{recordText(b)}</b>{pct(b) != null ? <small>{pct(b)}%</small> : null}</span>)}
      </div> : null}
    </section>
  );
}
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { MiniChart } from "@/components/ui/MiniChart";

export function Saved({ onOpen }) {
  const saved = useSaved();
  const [error, setError] = useState("");
  api.usePlayers([...new Set(saved.map((row) => row.id))]);
  return <>
    <div className="page-head"><h1>Saved props</h1><span className="saved-count">{saved.length} saved on this device</span></div>
    {error && <p role="status">{error}</p>}
    {!saved.length && <div className="glass panel saved-empty"><Bookmark aria-hidden="true" /><h2>No saved props yet</h2><p>Save a prop from Trends or Research to keep the player, line and matchup here.</p><a className="research-action" href="#trends">Browse trends</a></div>}
    <Record saved={saved} />
    <div className="saved-grid">{saved.map((entry) => {
      const p = api.player(entry.id);
      const sameGame = p && p.startsAt === entry.startsAt;
      const current = sameGame ? api.prizepicks(entry.id, entry.stat)?.standard : null;
      const result = savedResult(entry, api.gameLog(entry.id), resultValue);
      const change = current == null || entry.standardLine == null || entry.line !== entry.standardLine ? null : current - entry.standardLine;
      return <article key={entry.key} className="glass saved-card">
        <button type="button" className="saved-open" disabled={!p} onClick={() => onOpen(entry.id, sameGame ? { stat: entry.stat, line: entry.line } : { stat: entry.stat })}>
          <PlayerPhoto player={p || { name: entry.name, team: entry.team, espnId: entry.id, league: "NBA" }} height={46} />
          <span><strong>{p?.name || entry.name}</strong><small>{statByKey(entry.stat).label} · Saved {entry.line}{Number.isFinite(entry.score) ? ` · Score ${entry.score}` : ""}</small><small>{!p ? "Player unavailable in current roster" : sameGame ? p.next : entry.startsAt ? `Saved matchup ${new Date(entry.startsAt).toLocaleDateString()}` : "Research line"}</small></span>
        </button>
        {result && <div className={`saved-result is-${result.status}`} role="status">{result.status === "pending" ? "Waiting on the final box score" : <><b>{result.status === "hit" ? "Hit" : result.status === "miss" ? "Miss" : "Push"}</b> {Number(result.value.toFixed(1))} vs {entry.line} · {result.game.home ? "vs" : "@"} {result.game.opp}</>}</div>}
        <div className="saved-line"><span>Current standard <b>{current ?? "—"}</b></span><span>{current == null ? "No current standard for saved matchup" : change == null ? "Saved research line · standard shown" : change === 0 ? "Unchanged" : `${change > 0 ? "+" : ""}${change.toFixed(1)} since saved`}</span></div>
        {statByKey(entry.stat).research ? <span /> : <MiniChart games={api.gameLog(entry.id)} stat={entry.stat} line={entry.line} status={api.playerLoadState(entry.id)} />}
        <button type="button" className="saved-remove research-action" aria-label={`Remove saved ${entry.name} ${entry.stat}`} onClick={() => setError(removeSaved(entry.key) ? "" : "Device storage is unavailable.")}><Trash2 size={15} />Remove</button>
      </article>;
    })}</div>
  </>;
}
