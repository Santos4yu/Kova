import { Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";
import { TrendChart, WindowCards } from "@/research/Chart";
import { Numbers, PlayerHead, StatChips } from "@/research/Hero";
import { DefenseVsPosition, Injuries, OffenseVsDefense } from "@/research/Matchup";
import { HeadToHead, LastTen, LikeTonight } from "@/research/Panels";
import { avg } from "@/lib/utils";

const REST = [
  { key: "rest:0", label: "Back-to-back", test: (g) => g.rest === 0 },
  { key: "rest:1", label: "1 day rest", test: (g) => g.rest === 1 },
  { key: "rest:2", label: "2+ days rest", test: (g) => g.rest >= 2 },
];
const RESULT = [
  { key: "win", label: "Wins", test: (g) => g.win },
  { key: "loss", label: "Losses", test: (g) => !g.win },
];

function filterTests(log) {
  const names = [...new Set(log.flatMap((g) => g.without))];
  const tests = Object.fromEntries([...REST, ...RESULT].map((f) => [f.key, f.test]));
  names.forEach((name) => (tests[`out:${name}`] = (g) => g.without.includes(name)));
  return { names, tests };
}

const median = (list) => {
  if (!list.length) return 0;
  const sorted = list.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function PlayerResearch({ player, start }) {
  const log = api.gameLog(player.id);
  const [stat, setStat] = useState(start?.stat || "pts");
  const [line, setLine] = useState(start?.line ?? api.defaultLine(start?.stat || "pts"));
  const [where, setWhere] = useState("All");
  const [win, setWin] = useState("l10");
  const [active, setActive] = useState(() => new Set());
  const { names, tests } = useMemo(() => filterTests(log), [log]);

  const pool = useMemo(() => {
    let games = log.filter((g) => where === "All" || (where === "Home" ? g.home : !g.home));
    for (const key of active) games = games.filter(tests[key]);
    return games;
  }, [log, where, active, tests]);

  const windowGames = {
    l5: pool.slice(0, 5),
    l10: pool.slice(0, 10),
    l15: pool.slice(0, 15),
    szn: pool,
    h2h: pool.filter((g) => g.opp === player.opp),
  };
  const windows = [
    ["l5", "L5"],
    ["l10", "L10"],
    ["l15", "L15"],
    ["szn", "Season"],
    ["h2h", "H2H"],
  ].map(([key, label]) => {
    const values = windowGames[key].map((g) => valueOf(g, stat));
    return { key, label, games: values.length, hits: values.filter((v) => v > line).length, avg: avg(values) };
  });
  const shown = windowGames[win];
  const values = shown.map((g) => valueOf(g, stat));
  const hits = values.filter((v) => v > line).length;
  const info = statByKey(stat);
  const label = { l5: "last 5", l10: "last 10", l15: "last 15", szn: "season", h2h: `vs ${player.opp}` }[win];
  const caption = `Average, ${label}${where !== "All" ? ` · ${where}` : ""}`;
  const count = (test) => log.filter(test).length;
  const groups = [
    names.length && {
      label: "Teammates out",
      items: names.map((name) => ({ key: `out:${name}`, label: `No ${name}`, out: player.out.includes(name), tonight: player.out.includes(name), count: count(tests[`out:${name}`]) })),
    },
    { label: "Rest", items: REST.map((f) => ({ key: f.key, label: f.label, count: count(f.test), tonight: f.key === "rest:1" })) },
    { label: "Result", items: RESULT.map((f) => ({ key: f.key, label: f.label, count: count(f.test) })) },
  ].filter(Boolean);

  const pickStat = (key) => {
    setStat(key);
    setLine(api.defaultLine(key));
  };
  const toggle = (key) =>
    setActive((now) => {
      const next = new Set(now);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const matchTonight = () => setActive(new Set([...player.out.filter((n) => names.includes(n)).map((n) => `out:${n}`), "rest:1"]));
  const tonight = { label: `${player.home ? "" : "@"}${player.opp}` };

  return (
    <div className="research">
      <div className="research-main">
        <Glass className="panel panel-main">
          <PlayerHead player={player} teamColor={api.team(player.team).color} line={line} statLabel={info.label} />
          <StatChips value={stat} onChange={pickStat} />
          <Numbers average={avg(values)} median={median(values)} unit={info.short} caption={caption} hits={hits} total={shown.length} line={line} />
          <WindowCards windows={windows} value={win} onChange={setWin} />
          <div className="controls">
            <Segmented label="Games" options={["All", "Home", "Away"]} value={where} onChange={setWhere} className="c-where" />
            <div className="stepper c-line" aria-label="Line">
              <span className="stepper-l">Line</span>
              <button type="button" aria-label="Lower the line" onClick={() => setLine((l) => Math.max(0.5, l - 1))}>
                <Minus size={15} />
              </button>
              <output>{line}</output>
              <button type="button" aria-label="Raise the line" onClick={() => setLine((l) => l + 1)}>
                <Plus size={15} />
              </button>
            </div>
          </div>
          <TrendChart games={shown} stat={stat} line={line} tonight={win === "h2h" ? null : tonight} />
        </Glass>
        <LikeTonight groups={groups} active={active} onToggle={toggle} onMatch={matchTonight} fits={pool.length} delay={0.05} />
        <HeadToHead opp={player.opp} games={log.filter((g) => g.opp === player.opp)} stat={stat} delay={0.1} />
        <LastTen games={log} stat={stat} delay={0.14} />
      </div>
      <aside className="research-side">
        <DefenseVsPosition opp={player.opp} pos={player.pos} stat={stat} delay={0.06} />
        <OffenseVsDefense team={player.team} opp={player.opp} delay={0.1} />
        <Injuries team={player.team} opp={player.opp} delay={0.14} />
      </aside>
    </div>
  );
}

function Watch({ league, onPick }) {
  const list = api.players(league);
  return (
    <Glass className="panel">
      <PanelHead title="Players to watch tonight" />
      <div className="watch">
        {list.map((p) => (
          <button type="button" className="watch-item" key={p.id} onClick={() => onPick(p.id)}>
            <Avatar name={p.name} team={p.team} color={api.team(p.team).color} size={40} />
            <span>
              <strong>{p.name}</strong>
              <small>{p.next}</small>
            </span>
          </button>
        ))}
      </div>
    </Glass>
  );
}

export function Research({ league, playerId, start, onPick }) {
  const player = playerId ? api.player(playerId) : null;
  const ready = player && player.league === league && api.gameLog(player.id).length;
  return ready ? <PlayerResearch key={`${player.id}:${start?.stat || ""}`} player={player} start={start} /> : <Watch league={league} onPick={onPick} />;
}
