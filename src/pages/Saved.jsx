import { Bookmark, Trash2 } from "lucide-react";
import { useState } from "react";
import { useSaved, removeSaved } from "@/lib/saved-props";
import * as api from "@/data/api";
import { statByKey } from "@/data/stats";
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
    <div className="saved-grid">{saved.map((entry) => {
      const p = api.player(entry.id);
      const sameGame = p && p.startsAt === entry.startsAt;
      const current = sameGame ? api.prizepicks(entry.id, entry.stat)?.standard : null;
      const change = current == null || entry.standardLine == null || entry.line !== entry.standardLine ? null : current - entry.standardLine;
      return <article key={entry.key} className="glass saved-card">
        <button type="button" className="saved-open" disabled={!p} onClick={() => onOpen(entry.id, sameGame ? { stat: entry.stat, line: entry.line } : { stat: entry.stat })}>
          <PlayerPhoto player={p || { name: entry.name, team: entry.team, espnId: entry.id, league: "NBA" }} height={46} />
          <span><strong>{p?.name || entry.name}</strong><small>{statByKey(entry.stat).label} · Saved {entry.line}</small><small>{!p ? "Player unavailable in current roster" : sameGame ? p.next : entry.startsAt ? `Saved matchup ${new Date(entry.startsAt).toLocaleDateString()}` : "Research line"}</small></span>
        </button>
        <div className="saved-line"><span>Current standard <b>{current ?? "—"}</b></span><span>{current == null ? "No current standard for saved matchup" : change == null ? "Saved research line · standard shown" : change === 0 ? "Unchanged" : `${change > 0 ? "+" : ""}${change.toFixed(1)} since saved`}</span></div>
        {statByKey(entry.stat).research ? <span /> : <MiniChart games={api.gameLog(entry.id)} stat={entry.stat} line={entry.line} status={api.playerLoadState(entry.id)} />}
        <button type="button" className="saved-remove research-action" aria-label={`Remove saved ${entry.name} ${entry.stat}`} onClick={() => setError(removeSaved(entry.key) ? "" : "Device storage is unavailable.")}><Trash2 size={15} />Remove</button>
      </article>;
    })}</div>
  </>;
}
