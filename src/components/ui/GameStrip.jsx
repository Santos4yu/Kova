import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";

export function GameStrip({ value, onChange }) {
  const games = api.games();
  if (!games.length) return null;
  return <div className="game-strip" role="group" aria-label="Filter by game">
    <button type="button" aria-pressed={!value} onClick={() => onChange(null)}>All games</button>
    {games.map((game) => <button key={game.id} type="button" aria-pressed={value === game.id} onClick={() => onChange(value === game.id ? null : game.id)}>
      <span className="game-strip-teams"><TeamLogo abbr={game.away.team} size={18} />{game.away.team}<span>at</span><TeamLogo abbr={game.home.team} size={18} />{game.home.team}</span>
      <small>{game.state === "in" ? "Live" : game.state === "post" ? "Final" : new Date(game.startsAt).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })}</small>
    </button>)}
  </div>;
}
