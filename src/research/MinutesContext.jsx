import { Clock3 } from "lucide-react";
import { PanelHead } from "@/components/ui/Glass";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { avg } from "@/lib/utils";

export function MinutesContext({ shown, label, league }) {
  const games = [...shown].reverse();
  const values = games.map(game => game.min).filter(Number.isFinite);
  const scale = Math.max(48, ...values);
  const range = label[0].toUpperCase() + label.slice(1);
  const count = `${games.length} ${games.length === 1 ? "game" : "games"}`;

  return (
    <section className="panel glass minutes-panel" aria-label="Minutes by game">
      <PanelHead title={<><Clock3 size={16} aria-hidden="true" /> Minutes by game</>} aside={`${range} · ${count}`} />
      {values.length ? (
        <>
          <div className="minutes-summary"><strong>{avg(values).toFixed(1)}</strong><span>min average{values.length < games.length ? ` · ${values.length} recorded` : ""}</span></div>
          <div className="minutes-scroll" tabIndex={0} role="region" aria-label="Game-by-game playing time">
            <ol className="minutes-series" style={{ "--game-count": games.length }}>
              {games.map(game => {
                const date = game.date.split("-").slice(1).join("/");
                const value = Number.isFinite(game.min) ? Number(game.min.toFixed(1)) : null;
                return (
                  <li key={game.date} aria-label={`${game.date}, ${game.opp}, ${value == null ? "minutes unavailable" : `${value} minutes`}`}>
                    <div className="minutes-plot">
                      <div className="minutes-bar" style={{ height: value == null ? 0 : `${value / scale * 100}%` }}>
                        <span>{value ?? "—"}</span>
                      </div>
                    </div>
                    <div className="minutes-date"><TeamLogo abbr={game.opp} league={league} size={18} /><b>{game.opp}</b><small>{date}</small></div>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      ) : <p className="empty">No minutes recorded for these games.</p>}
    </section>
  );
}
