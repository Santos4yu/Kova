import { valueOf } from "@/data/stats";

export function MiniChart({ games, stat, line, status = "ready" }) {
  if (!games.length) return <span className="mini-pending">{status === "loading" || status === "idle" ? "Games loading…" : "History unavailable"}</span>;
  const shown = games.slice(0, 10).slice().reverse();
  const values = shown.map((game) => valueOf(game, stat));
  const top = Math.max(...values, line * 1.2, 1);
  return <svg className="prop-mini" viewBox="0 0 120 38" role="img" aria-label={`${shown.length} game results, oldest first; line ${line}`}>
    {shown.map((game, index) => {
      const height = Math.max(1, values[index] / top * 32);
      return <rect key={game.id || game.date} x={index * 12 + 2} y={35 - height} width="8" height={height} rx="2" className={values[index] > line ? "mini-hit" : "mini-miss"}><title>{game.date}: {values[index]}, {game.min} minutes</title></rect>;
    })}
    <line x1="0" x2="120" y1={35 - line / top * 32} y2={35 - line / top * 32} className="mini-line" />
  </svg>;
}
