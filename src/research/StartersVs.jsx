import { ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { standard as ppIcon } from "@/assets/prizepicks";
import { Glass } from "@/components/ui/Glass";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";

const POS_NAME = { PG: "Point guards", SG: "Shooting guards", SF: "Small forwards", PF: "Power forwards", DC: "Starting centers", G: "All guards", F: "All forwards", C: "All centers" };
const LIMIT = 15;
const MINUTES_BAND = 8;

const when = (iso) => {
  const days = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(`${iso}T12:00:00`).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 31) return `${days} days ago`;
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// Starters at a position who faced tonight's opponent this season (bench
// players only on nights they started; the player himself left out), each
// against his own standard PrizePicks line that night, for the stat picked.
export function StartersVs({ player, stat }) {
  const { opp } = player;
  const [selected, setPosition] = useState(null);
  const [similarMinutes, setSimilarMinutes] = useState(true);
  const listRef = useRef(null);
  const data = api.useStarters(opp);
  const info = statByKey(stat);
  const listed = api.listedPosition(player);
  const position = selected || (listed && api.startersVs(opp, listed).length ? listed : POS_NAME[player.pos] ? player.pos : "G");
  const recent = api.gameLog(player.id).filter(game => game.type !== "pre" && game.min > 0).slice(0, 5);
  const minutes = recent.length ? recent.reduce((sum, game) => sum + game.min, 0) / recent.length : null;
  const filterMinutes = similarMinutes && minutes != null;
  const rows = api
    .startersVs(opp, position)
    .filter(r => r.started !== false && String(r.espnId) !== String(player.id) && (!filterMinutes || Math.abs(r.min - minutes) <= MINUTES_BAND))
    .slice(0, LIMIT)
    .map((r) => {
    const value = valueOf(r, stat);
    const line = r.lines?.[stat] ?? null;
    return { ...r, value, line, outcome: line == null ? null : value > line ? "over" : value < line ? "under" : "push" };
  });
  const lined = rows.filter((r) => r.line != null);
  const overs = lined.filter(r => r.outcome === "over").length;
  const pushes = lined.filter(r => r.outcome === "push").length;
  const diff = lined.length ? lined.reduce((sum, r) => sum + r.value - r.line, 0) / lined.length : null;
  const resetScroll = () => listRef.current?.scrollTo({ top: 0 });
  return (
    <Glass className="panel sv">
      <header className="sv-header">
        <div className="sv-heading">
          <h2>Comparable starters <span>vs {opp}</span><TeamLogo abbr={opp} size={16} /></h2>
          <div className="sv-position">
            <select className="fbtn" aria-label="Comparable position" value={position}
              onChange={event => { setPosition(event.target.value); resetScroll(); }}>
              <optgroup label="Confirmed starting position">
                {["PG", "SG", "SF", "PF", "DC"].map(slot => <option key={slot} value={slot}>{api.positionLabel(slot)}</option>)}
              </optgroup>
              <optgroup label="Position groups">
                {["G", "F", "C"].map(group => <option key={group} value={group}>{POS_NAME[group]}</option>)}
              </optgroup>
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>
        </div>
        {data.status === "ready" && <div className="sv-summary">
          <span>{rows.length} recent starts</span>
          <span>{lined.length ? `${overs}/${lined.length} over${pushes ? ` · ${pushes} push${pushes === 1 ? "" : "es"}` : ""}` : "No archived lines in sample"}</span>
          {diff != null && <span className={diff > 0 ? "good" : diff < 0 ? "bad" : ""}>{diff >= 0 ? "+" : ""}{diff.toFixed(1)} avg vs line</span>}
        </div>}
        {minutes != null && <button type="button" className="sv-minutes-toggle" aria-pressed={similarMinutes}
          onClick={() => { setSimilarMinutes(value => !value); resetScroll(); }}>
          {similarMinutes ? `Within ${MINUTES_BAND} min of ${minutes.toFixed(0)}` : "Any minutes"}
        </button>}
      </header>
      {data.status === "loading" ? (
        <p className="empty">Loading starters…</p>
      ) : data.status === "error" ? (
        <p className="empty">
          Couldn't load starters.{" "}
          <button type="button" className="btn" onClick={data.retry}>
            Try again
          </button>
        </p>
      ) : rows.length ? (
        <div className="sv-list" ref={listRef} tabIndex={0} role="region" aria-label={`${POS_NAME[position]} vs ${opp} results`}>
          <div className="sv-row sv-top">
            <span>Player</span>
            <span>Minutes</span>
            <span>Result</span>
          </div>
          {rows.map((r) => {
            const top = Math.max(r.line ?? 0, r.value, 1) * 1.25;
            return (
              <div className="sv-row" key={`${r.date}-${r.espnId}`}>
                <span className="sv-who">
                  <PlayerPhoto player={{ name: r.name, team: r.team, league: "NBA", espnId: r.espnId }} height={34} />
                  <span className="sv-name">
                    <strong>{r.name}</strong>
                    <small>
                      <TeamLogo abbr={r.team} size={13} /> {when(r.date)} · {r.atTeam ? "@" : "vs"} {opp}
                    </small>
                  </span>
                </span>
                <span className="sv-min">{r.min}</span>
                <span className="sv-res">
                  <b className={r.outcome === "over" ? "good" : r.outcome === "under" ? "bad" : ""}>{r.value} <small>{info.short}</small></b>
                  <span className="sv-bar" aria-hidden="true">
                    <i className={r.outcome ? `is-${r.outcome}` : ""} style={{ width: `${(r.value / top) * 100}%` }} />
                    {r.line != null ? <em style={{ left: `${(r.line / top) * 100}%` }} /> : null}
                  </span>
                  {r.line != null ? (
                    <small className="sv-line">
                      Line {r.line} <img src={ppIcon} alt="PrizePicks" width="12" height="12" />
                    </small>
                  ) : (
                    <small className="sv-line sv-noline">No line saved</small>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="empty">{filterMinutes ? "No starts match this minutes range. Tap the minutes filter to widen it." : `No recorded starts at this position vs ${opp}.`}</p>
      )}
      {lined.length > 0 && <div className="sv-legend"><span className="good">● Over</span><span className="bad">● Under</span><span>● Push</span></div>}
    </Glass>
  );
}
