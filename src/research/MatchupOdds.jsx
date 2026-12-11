import { Activity } from "lucide-react";
import { PanelHead } from "@/components/ui/Glass";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";

const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const signed = value => value === 0 ? "PK" : `${value > 0 ? "+" : ""}${format.format(value)}`;

export function MatchupOdds({ player }) {
  const game = api.games().find(game => game.startsAt === player.startsAt &&
    [game.away.team, game.home.team].includes(player.team));
  if (!game) return null;
  const predictor = game.espnPredictor;
  const spread = game.draftKingsSpread;
  const hasProjection = [predictor?.away, predictor?.home].every(value =>
    Number.isFinite(value) && value >= 0 && value <= 100);

  return (
    <section className="panel glass matchup-market" aria-label="Game outlook">
      <PanelHead title={<><Activity size={16} aria-hidden="true" /> Game outlook</>} />
      <div className="market-predictor">
        <h3>ESPN win projection</h3>
        {hasProjection ? (
          <>
            <div className="market-projections">
              <span><TeamLogo abbr={game.away.team} league={player.league} size={24} /><b>{game.away.team}</b><strong>{format.format(predictor.away)}%</strong></span>
              <span><strong>{format.format(predictor.home)}%</strong><b>{game.home.team}</b><TeamLogo abbr={game.home.team} league={player.league} size={24} /></span>
            </div>
            <div className="market-split" aria-hidden="true"><i style={{ flex: predictor.away }} /><i style={{ flex: predictor.home }} /></div>
          </>
        ) : <p className="market-unavailable">ESPN has no projection for this game.</p>}
      </div>
      <div className="market-spreads">
        <h3 className="spread-heading">DraftKings spread<img src="https://a.espncdn.com/i/betting/Draftkings_Dark.svg" alt="" width="78" height="20" /></h3>
        {spread ? (
          <dl>
            {["away", "home"].map(side => (
              <div key={side}>
                <dt><TeamLogo abbr={game[side].team} league={player.league} size={18} />{game[side].team} <small>{side}</small></dt>
                <dd><strong>{Number.isFinite(spread[side]?.line) ? signed(spread[side].line) : "—"}</strong>
                  {Number.isFinite(spread[side]?.price) && <small>{signed(spread[side].price)}</small>}
                </dd>
              </div>
            ))}
          </dl>
        ) : <p className="market-unavailable">No DraftKings spread available.</p>}
      </div>
    </section>
  );
}
