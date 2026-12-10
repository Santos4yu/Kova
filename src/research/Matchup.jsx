import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Dropdown } from "@/components/ui/Dropdown";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { partsOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn, easyRank, one, ordinal } from "@/lib/utils";

const DVP_STATS = [
  ["pts", "Points"],
  ["reb", "Rebounds"],
  ["ast", "Assists"],
  ["tpm", "3-Pointers"],
  ["stl", "Steals"],
  ["blk", "Blocks"],
];
const POS_NAME = { G: "Guards", F: "Forwards", C: "Centers" };
const POSITION_GROUP = { PG: "G", SG: "G", SF: "F", PF: "F", DC: "C" };
const POSITION_NAME = { ...POS_NAME, PG: "PG · Point guard", SG: "SG · Shooting guard", SF: "SF · Small forward", PF: "PF · Power forward", DC: "C · Center" };
const WINDOWS = [{ value: "szn", label: "Season" }, { value: "l10", label: "Last 10" }, { value: "l5", label: "Last 5" }];

// Rank 1 allows the fewest, 30 the most: a high rank is a soft spot.
const strength = (rank) => (rank >= 21 ? { key: "soft", label: "Soft" } : rank <= 10 ? { key: "tough", label: "Tough" } : { key: "even", label: "Average" });

// Defense vs position: what tonight's opponent allows to the player's
// position, for the season and its last 10 and 5 games. Ranks show easiest
// first (#1 allows the most).
export function DefenseVsPosition({ opp, pos, stat, delay }) {
  const positions = api.positionsFor(opp);
  const [position, setPosition] = useState(positions.includes(pos) ? pos : positions[0]);
  const [win, setWin] = useState("szn");
  const group = POSITION_GROUP[position];
  const selectedRows = api.matchup(opp, position);
  const fallback = group && !selectedRows ? api.matchup(opp, group) : null;
  const rows = selectedRows || fallback;
  const detailed = Boolean(group && selectedRows);
  const windows = WINDOWS.filter(({ value }) => Object.values(rows || {}).some(row => row[value]?.[1] != null));
  const activeWindow = windows.some(({ value }) => value === win) ? win : "szn";
  const coverage = api.positionCoverage(opp, position, activeWindow);
  const picked = partsOf(stat);
  const reduce = useReducedMotion();
  return (
    <Glass className="panel o-dvp" delay={delay}>
      <PanelHead
        title="Defense vs position"
        aside={
          <span className="aside-team">
            <TeamLogo abbr={opp} size={18} />
            {api.team(opp).name}
          </span>
        }
      />
      <div className="dvp-tools">
        <Dropdown
          label="Defensive position"
          display={POS_NAME[position] || api.positionLabel(position)}
          options={positions.map(value => ({ value, label: POSITION_NAME[value] }))}
          value={position}
          onChange={value => { setPosition(value); setWin("szn"); }}
          describeTrigger
        />
        {windows.length > 1 && <Segmented
          label="Window"
          size="sm"
          options={windows}
          value={activeWindow}
          onChange={setWin}
        />}
      </div>
      {detailed && <p className="dvp-coverage">{coverage ?? 0}{activeWindow === "szn" ? "" : activeWindow === "l10" ? " of 10" : " of 5"} games · {api.hasConfirmedStarterDefense() ? `Per opposing starting ${api.positionLabel(position)} · NBA confirmed lineups` : "ESPN listed positions"}</p>}
      {fallback && <p className="dvp-coverage" role="status">Limited {api.positionLabel(position)} data. Showing {POS_NAME[group].toLowerCase()}.</p>}
      {rows ? (
        <div className="dvp">
          <div className="dvp-row dvp-top">
            <span>Stat</span>
            <span />
            <span className={cn(activeWindow === "szn" && "is-on")}>Szn</span>
            <span className={cn(activeWindow === "l10" && "is-on")}>L10</span>
            <span className={cn(activeWindow === "l5" && "is-on")}>L5</span>
            <span />
          </div>
          {DVP_STATS.map(([key, name]) => {
            const row = rows[key];
            if (!row) return null;
            const [value, rank] = row[activeWindow] || [];
            const average = api.matchupLeagueAverage(fallback ? group : position, key, activeWindow);
            const difference = value != null && average > 0 ? Math.round((value / average - 1) * 100) : null;
            const s = rank == null ? null : strength(rank);
            return (
              <div className={cn("dvp-row", picked.includes(key) && "is-picked")} key={key}>
                <span className="dvp-stat">
                  <strong>{name}</strong>
                  <small>{value == null ? "Unavailable" : `${one(value)} allowed`}</small>
                  {difference != null && <small>
                    NBA avg {one(average)} · <span className={difference > 0 ? "rank-soft" : difference < 0 ? "rank-tough" : ""}>{difference > 0 ? "+" : ""}{difference}%</span>
                  </small>}
                </span>
                <span className="dvp-bar">
                  {s && <motion.i className={`is-${s.key}`} initial={reduce ? false : { width: 0 }} animate={{ width: `${(rank / 30) * 100}%` }} transition={soft} />}
                </span>
                {["szn", "l10", "l5"].map((w) => {
                  const rank = row[w]?.[1];
                  return rank == null ? <span key={w} className="dvp-rank" aria-label="Unavailable">—</span> : (
                    <span key={w} className={cn("dvp-rank", `is-${strength(rank).key}`, w === activeWindow && "is-on")}>
                      #{easyRank(rank)}
                    </span>
                  );
                })}
                {s && <span className={cn("tag", `tag-${s.key}`)}>{s.label}</span>}
              </div>
            );
          })}
          <div className="dvp-scale" aria-hidden="true">
            <span>Tough</span>
            <i />
            <span>Soft</span>
          </div>
          <p className="dvp-coverage dvp-rank-note">Rank #1 allows the most.</p>
        </div>
      ) : (
        <p className="empty">No numbers for this matchup yet.</p>
      )}
    </Glass>
  );
}

const OVD = [
  ["pts", "Points"],
  ["reb", "Rebounds"],
  ["ast", "Assists"],
  ["tpp", "3-point %"],
  ["pace", "Pace"],
];

// Offense vs defense: the player's team on offense against tonight's
// opponent on defense, rank for rank. The longer side of each bar has the
// edge.
export function OffenseVsDefense({ team, opp, delay }) {
  const ours = api.teamRanks(team);
  const theirs = api.teamRanks(opp);
  const reduce = useReducedMotion();
  if (!ours || !theirs) return null;
  return (
    <Glass className="panel o-ovd" delay={delay}>
      <PanelHead title="Offense vs defense" />
      <div className="ovd-head">
        <span>
          <TeamLogo abbr={team} size={20} />
          {team} offense
        </span>
        <span>
          {opp} defense
          <TeamLogo abbr={opp} size={20} />
        </span>
      </div>
      <div className="ovd">
        {OVD.map(([key, name]) => {
          const [offValue, offRank] = ours.off[key];
          const [defValue, defRank] = theirs.def[key];
          // Offense rank 1 is best; defense rank 1 is best. Turn both into
          // "how strong" from 0 to 1 and split the bar by strength.
          const offStrength = (31 - offRank) / 30;
          const defStrength = (31 - defRank) / 30;
          const share = offStrength / (offStrength + defStrength);
          const edge = share >= 0.5 ? team : opp;
          return (
            <div className="ovd-row" key={key}>
              <div className="ovd-labels">
                <span>
                  <b>{key === "pace" ? ordinal(offRank) : `#${offRank}`}</b> {key === "tpp" ? `${one(offValue)}%` : one(offValue)}
                </span>
                <strong>{name}</strong>
                <span>
                  {key === "tpp" ? `${one(defValue)}%` : one(defValue)} <b>{key === "pace" ? ordinal(defRank) : `#${easyRank(defRank)}`}</b>
                </span>
              </div>
              <div className="ovd-bar" aria-label={`Edge ${edge}`}>
                <motion.i className="ovd-off" initial={reduce ? false : { width: "50%" }} animate={{ width: `${share * 100}%` }} transition={soft} />
                <i className="ovd-def" />
                <span className="ovd-mid" />
              </div>
            </div>
          );
        })}
      </div>
    </Glass>
  );
}

const STATUS_KEY = { Out: "out", Doubtful: "doubt", Questionable: "q" };

export function Injuries({ team, opp, delay }) {
  const [side, setSide] = useState(opp || team);
  const list = api.injuries(side);
  const sides = opp ? [opp, team] : [team];
  const counts = Object.fromEntries(sides.map((t) => [t, api.injuries(t).length]));
  return (
    <Glass className="panel o-inj" delay={delay}>
      <PanelHead title="Injuries" />
      <Segmented
        label="Team"
        size="sm"
        stretch
        options={sides.map((t) => ({
          value: t,
          label: (
            <span className="inj-team">
              <TeamLogo abbr={t} size={16} />
              {t} · {counts[t]}
            </span>
          ),
        }))}
        value={side}
        onChange={setSide}
        className="inj-switch"
      />
      {list.length ? (
        <div className="inj">
          {list.map((p) => (
            <div className="inj-row" key={p.name}>
              <span className="inj-who">
                <strong>
                  {p.name} <small>{p.pos}</small>
                </strong>
                <small>{p.note}</small>
              </span>
              <span className={cn("tag", `tag-${STATUS_KEY[p.status] || "q"}`)}>{p.status}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">{api.injuriesKnown(side) ? "No injuries reported." : "No injury report for this game yet."}</p>
      )}
    </Glass>
  );
}
