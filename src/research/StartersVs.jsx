import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { standard as ppIcon } from "@/assets/prizepicks";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { Segmented } from "@/components/ui/Segmented";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const POS_NAME = { G: "Guards", F: "Forwards", C: "Centers" };
const SHOW = 6;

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
export function StartersVs({ opp, pos, stat, delay, exclude }) {
  const [position, setPosition] = useState(POS_NAME[pos] ? pos : "G");
  const [all, setAll] = useState(false);
  const reduce = useReducedMotion();
  const data = api.useStarters(opp);
  const info = statByKey(stat);
  const rows = api
    .startersVs(opp, position)
    .filter((r) => r.started !== false && r.name !== exclude)
    .map((r) => {
    const value = valueOf(r, stat);
    const line = r.lines?.[stat] ?? null;
    return { ...r, value, line, over: line != null ? value > line : null };
  });
  const lined = rows.filter((r) => r.line != null);
  const overs = lined.filter((r) => r.over).length;
  const diff = lined.length ? lined.reduce((n, r) => n + (r.value - r.line), 0) / lined.length : 0;
  const diffPct = lined.length ? (lined.reduce((n, r) => n + (r.value - r.line) / r.line, 0) / lined.length) * 100 : 0;
  const shown = all ? rows : rows.slice(0, SHOW);
  const sign = (n, d = 1) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(d)}`;
  return (
    <Glass className="panel sv" delay={delay}>
      <PanelHead
        title={`Starting ${POS_NAME[position].toLowerCase()} vs ${opp}`}
        aside={
          <span className="aside-team">
            <TeamLogo abbr={opp} size={18} /> {info.label}
          </span>
        }
      />
      <div className="sv-tools">
        <Segmented label="Position" size="sm" options={["G", "F", "C"].map((p) => ({ value: p, label: POS_NAME[p] }))} value={position} onChange={(p) => { setPosition(p); setAll(false); }} />
      </div>
      {lined.length ? (
        <div className="sv-sum">
          <div>
            <span>Went over</span>
            <b className={overs / lined.length >= 0.55 ? "good" : overs / lined.length <= 0.45 ? "bad" : ""}>
              {overs} of {lined.length}
            </b>
          </div>
          <div>
            <span>Avg vs line</span>
            <b className={diff > 0 ? "good" : diff < 0 ? "bad" : ""}>
              {sign(diff)} <small>({sign(diffPct)}%)</small>
            </b>
          </div>
        </div>
      ) : null}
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
        <div className="sv-list">
          <div className="sv-row sv-top">
            <span>Player</span>
            <span>Min</span>
            <span>{info.short}</span>
          </div>
          {shown.map((r) => {
            const top = Math.max(r.line ?? 0, r.value, 1) * 1.25;
            return (
              <div className="sv-row" key={`${r.date}-${r.name}`}>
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
                  <b className={r.over == null ? "" : r.over ? "good" : "bad"}>{r.value}</b>
                  <span className="sv-bar" aria-hidden="true">
                    <motion.i className={r.over == null ? "" : r.over ? "is-over" : "is-under"} initial={reduce ? false : { width: 0 }} animate={{ width: `${(r.value / top) * 100}%` }} transition={soft} />
                    {r.line != null ? <em style={{ left: `${(r.line / top) * 100}%` }} /> : null}
                  </span>
                  {r.line != null ? (
                    <small className="sv-line">
                      {r.line} <img src={ppIcon} alt="PrizePicks" width="12" height="12" />
                    </small>
                  ) : (
                    <small className="sv-line sv-noline">No line saved</small>
                  )}
                </span>
              </div>
            );
          })}
          {rows.length > SHOW ? (
            <button type="button" className="btn sv-more" onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${rows.length}`}
            </button>
          ) : null}
        </div>
      ) : (
        <p className="empty">No starters at this position have faced {opp} yet.</p>
      )}
    </Glass>
  );
}
