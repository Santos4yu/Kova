import { Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";
import { TrendChart } from "@/research/Chart";
import { Numbers, PlayerHead, StatChips } from "@/research/Hero";
import { HeadToHead, LastTen, LikeTonight, Matchup, SplitTiles } from "@/research/Panels";
import { avg } from "@/lib/utils";

const POS_LABEL = { G: "guards", F: "forwards", C: "centers" };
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

function PlayerResearch({ player, start }) {
  const log = api.gameLog(player.id);
  const [stat, setStat] = useState(start?.stat || "pts");
  const [line, setLine] = useState(start?.line ?? api.defaultLine(stat));
  const [where, setWhere] = useState("All");
  const [win, setWin] = useState(10);
  const [active, setActive] = useState(() => new Set());
  const { names, tests } = useMemo(() => filterTests(log), [log]);
  const vsOpp = `vs ${player.opp}`;

  const pool = useMemo(() => {
    let games = log.filter((g) => where === "All" || (where === "Home" ? g.home : where === "Away" ? !g.home : g.opp === player.opp));
    for (const key of active) games = games.filter(tests[key]);
    return games;
  }, [log, where, active, tests, player.opp]);

  const shown = win ? pool.slice(0, win) : pool;
  const values = shown.map((g) => valueOf(g, stat));
  const hits = values.filter((v) => v > line).length;
  const unit = statByKey(stat).short;
  const caption = `Average, ${win ? `last ${shown.length}` : "season"}${where !== "All" ? ` · ${where}` : ""}`;
  const split = (label, games) => ({ label, games: games.length, value: avg(games.map((g) => valueOf(g, stat))) });
  const tiles = [
    split("Home", log.filter((g) => g.home)),
    split("Away", log.filter((g) => !g.home)),
    split(vsOpp, log.filter((g) => g.opp === player.opp)),
    split("Season", log),
  ];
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

  return (
    <>
      <Glass className="panel panel-main">
        <PlayerHead player={player} teamColor={api.team(player.team).color} />
        <StatChips value={stat} onChange={pickStat} />
        <Numbers average={avg(values)} unit={unit} caption={caption} hits={hits} total={shown.length} line={line} />
        <div className="controls">
          <Segmented label="Games" options={["All", "Home", "Away", vsOpp]} value={where} onChange={setWhere} className="c-where" />
          <Segmented
            label="Window"
            options={[
              { value: 5, label: "L5" },
              { value: 10, label: "L10" },
              { value: 20, label: "L20" },
              { value: 0, label: "Season" },
            ]}
            value={win}
            onChange={setWin}
            className="c-win"
          />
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
        <TrendChart games={shown} stat={stat} line={line} />
        <SplitTiles tiles={tiles} line={line} />
      </Glass>
      <LikeTonight groups={groups} active={active} onToggle={toggle} onMatch={matchTonight} fits={pool.length} delay={0.05} />
      <div className="duo">
        <Matchup opp={player.opp} posLabel={POS_LABEL[player.pos] || player.position.toLowerCase() + "s"} rows={api.matchup(player.opp, player.pos)} stat={stat} delay={0.1} />
        <HeadToHead opp={player.opp} games={log.filter((g) => g.opp === player.opp)} stat={stat} delay={0.13} />
      </div>
      <LastTen games={log} stat={stat} delay={0.16} />
    </>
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
