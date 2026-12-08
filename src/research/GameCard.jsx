import { CalendarDays } from "lucide-react";
import { Popover } from "@/components/ui/Popover";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { POTENTIALS, statByKey, valueOf } from "@/data/stats";
import { cn } from "@/lib/utils";

const STATS = [
  ["min", "MIN"],
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
  ["tpm", "3PM"],
  ["stl", "STL"],
  ["blk", "BLK"],
  ["tov", "TO"],
  ["fg", "FG"],
];
const POS = { G: "Guard", F: "Forward", C: "Center" };

function Missing({ team, list, league }) {
  return (
    <div className="gc-out">
      <div className="gc-out-head">
        <TeamLogo abbr={team} league={league} size={16} />
        {team} out
      </div>
      {list.length ? (
        list.map((p) => (
          <div className="gc-out-row" key={p.name}>
            <span>
              <strong>{p.name}</strong>
              {p.pos ? <small>{POS[p.pos] || p.pos}</small> : null}
            </span>
            <em>Out</em>
          </div>
        ))
      ) : (
        <div className="gc-none">Everyone played</div>
      )}
    </div>
  );
}

// One game's box score, opened from its bar: the score, his line, the stat
// picked against tonight's line, and who sat for both teams. It sits beside
// the bar on a computer and rises from the bottom on a phone; tapping
// anywhere else closes it.
export function GameCard({ game, player, stat, line, anchorRef, onClose }) {
  if (!game) return <Popover anchorRef={anchorRef} open={false} onClose={onClose} />;
  const info = statByKey(stat);
  const value = valueOf(game, stat);
  const over = value > line;
  const pot = POTENTIALS[stat];
  const d = new Date(`${game.date}T12:00:00`);
  const [us, them] = game.score || [];
  const box = { ...game, fg: game.fga ? `${game.fgm}-${game.fga}` : "–" };
  return (
    <Popover anchorRef={anchorRef} open onClose={onClose} label="Game details" placement="side" width={300} height={430} className="gc">
      <div className="gc-head">
        <span className="gc-date">
          <CalendarDays size={13} />
          {d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </span>
        <span className="gc-match">
          <TeamLogo abbr={player.team} league={player.league} size={18} />
          {game.home ? "vs" : "@"}
          <TeamLogo abbr={game.opp} league={player.league} size={18} />
          {game.opp}
        </span>
        {us != null ? (
          <span className={cn("gc-score", game.win ? "good" : "bad")}>
            {us}-{them} <b>{game.win ? "W" : "L"}</b>
          </span>
        ) : null}
      </div>
      <div className="gc-hero">
        <div>
          <span className="gc-k">{info.label}</span>
          <b className={over ? "good" : "bad"}>{value}</b>
        </div>
        {pot && game[pot.key] != null ? (
          <div>
            <span className="gc-k">{pot.label}</span>
            <b>{game[pot.key]}</b>
          </div>
        ) : null}
        <span className={cn("tag", over ? "tag-soft" : "tag-tough")}>
          {over ? "Over" : "Under"} {line}
        </span>
      </div>
      <div className="gc-grid">
        {STATS.map(([key, label]) => (
          <div key={key} className={cn(info.parts ? info.parts.includes(key) && "is-picked" : key === stat && "is-picked")}>
            <b>{box[key] ?? "–"}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <Missing team={player.team} list={(game.without || []).map((n) => ({ name: api.fullName(n) }))} league={player.league} />
      <Missing team={game.opp} list={game.oppOut || []} league={player.league} />
      <div className="gc-foot">
        <span>{game.rest === 0 ? "Back-to-back" : `${game.rest} day${game.rest === 1 ? "" : "s"} rest`}</span>
        <span>
          {game.win ? "Won" : "Lost"} by {Math.abs(game.margin)}
        </span>
      </div>
    </Popover>
  );
}
