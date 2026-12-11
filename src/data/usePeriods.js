import { useEffect, useState } from "react";
import { verifiedSplits } from "./periods";

const cache = new Map();
async function eventData(id) {
  if (!cache.has(id)) {
    const request = fetch("/api/periods?event=" + encodeURIComponent(id), { signal: AbortSignal.timeout(12000) })
      .then(response => {
        if (!response.ok) throw new Error("Unavailable");
        return response.json();
      }).catch(() => { cache.delete(id); return {}; });
    cache.set(id, request);
  }
  return cache.get(id);
}

export function usePeriods(playerId, games, enabled) {
  const [results, setResults] = useState({});
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    const queue = games.slice();
    async function consume() {
      while (!stopped && queue.length) {
        const game = queue.shift();
        const data = await eventData(game.id);
        if (!stopped) setResults(old => ({ ...old, [game.id]: verifiedSplits(game, data[playerId]) }));
      }
    }
    for (let i = 0; i < 4; i++) consume();
    return () => { stopped = true; };
  }, [enabled, playerId, games]);
  return results;
}
