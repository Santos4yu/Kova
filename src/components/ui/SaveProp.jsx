import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState } from "react";
import { savedKey, toggleSaved, useSaved } from "@/lib/saved-props";
import * as api from "@/data/api";

export function SaveProp({ player, stat, line }) {
  const saved = useSaved();
  const [error, setError] = useState("");
  const selected = saved.some((row) => row.key === savedKey(player, stat));
  const Icon = selected ? BookmarkCheck : Bookmark;
  const toggle = () => {
    if (!selected && saved.length >= 50) { setError("Remove a saved prop before adding another. Limit 50."); return; }
    setError(toggleSaved(player, stat, line, api.prizepicks(player.id, stat)?.standard) ? "" : "Device storage is unavailable.");
  };
  return <span className="save-control">
    <button type="button" className="research-action" aria-label={selected ? `Unsave ${player.name} ${stat}` : `Save ${player.name} ${stat}`} aria-pressed={selected} onClick={toggle}><Icon size={16} />{selected ? "Saved" : "Save"}</button>
    {error && <span role="status" className="action-error">{error}</span>}
  </span>;
}
