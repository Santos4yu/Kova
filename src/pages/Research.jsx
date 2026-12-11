import { useDesktopResearch } from "@/lib/useDesktopResearch";
import { DepthChart } from "@/research/DepthChart";
import { Minus, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { Glass, PanelHead } from "@/components/ui/Glass";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";
import { TrendChart, WindowCards } from "@/research/Chart";
import { FilterBar, NO_FILTERS, passes } from "@/research/Filters";
import { Numbers, PlayerHead, StatChips } from "@/research/Hero";
import { MatchupSummary, LastTen, LikeTonight } from "@/research/Panels";
import { GradeCard } from "@/research/Grade";
import { LineDropdown } from "@/research/PrizePicks";
import { gradeProp } from "@/lib/model";
import { ShotChart } from "@/research/ShotChart";
import { StartersVs } from "@/research/StartersVs";
import { LineMoves } from "@/research/PrizePicks";
import { SideTabs } from "@/research/SideTabs";
import { avg } from "@/lib/utils";
import { Empty, Failed, Loading } from "@/components/ui/State";
import { Later } from "@/components/ui/Later";
import { SaveProp } from "@/components/ui/SaveProp";
import { ShareResearch } from "@/components/ui/ShareResearch";
import { PlayerStatus } from "@/components/ui/PlayerStatus";
import { MinutesContext } from "@/research/MinutesContext";
import { ResearchFilterPanel, ResearchShortcuts } from "@/research/MobileResearchTools";

const median = (list) => {
  if (!list.length) return 0;
  const sorted = list.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function PlayerResearch({ player, start, onPick }) {
  const desktop = useDesktopResearch();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterToggle = useRef(null);
  const shotRef = useRef(null);
  const log = api.gameLog(player.id);
  const [stat, setStat] = useState(start?.stat || "pts");
  const lineFor = (key) => api.prizepicks(player.id, key)?.standard ?? api.defaultLine(key, player.id);
  const [line, setLine] = useState(start?.line ?? lineFor(start?.stat || "pts"));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [win, setWin] = useState("l10");
  const [active, setActive] = useState(() => new Set());
  const [sideTab, setSideTab] = useState("matchup");
  const overviewRef = useRef(null);
  const detailsRef = useRef(null);
  const names = useMemo(() => [...new Set(log.flatMap((g) => g.without))], [log]);
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const target = useMemo(() => api.similarityTarget(player, stat), [player, stat]);

  const pool = useMemo(() => {
    let games = log.filter((g) => passes(g, filters, target));
    for (const name of active) games = games.filter((g) => g.without.includes(name));
    return games;
  }, [log, filters, active, target]);

  const windowGames = {
    l5: pool.slice(0, 5),
    l10: pool.slice(0, 10),
    l15: pool.slice(0, 15),
    // This season's games (the log holds last season's too, for head to head).
    szn: pool.filter((g) => g.current !== false),
    h2h: player.opp ? pool.filter((g) => g.opp === player.opp) : [],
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
  const label = { l5: "last 5", l10: "last 10", l15: "last 15", szn: "season", h2h: `vs ${player.opp || "tonight's opponent"}` }[win];
  const filterCount = Object.keys(NO_FILTERS).filter(key => JSON.stringify(filters[key]) !== JSON.stringify(NO_FILTERS[key])).length + active.size;
  const filtered = filterCount > 0;
  const caption = `Average, ${label}${filtered ? " · filtered" : ""}`;
  const groups = names.length
    ? [
        {
          label: "Teammates out",
          items: names.map((name) => ({
            key: name,
            label: `No ${name}`,
            out: player.out.includes(name),
            tonight: player.out.includes(name),
            count: log.filter((g) => g.without.includes(name)).length,
          })),
        },
      ]
    : [];

  const board = api.prizepicks(player.id, stat);
  const pickStat = (key) => {
    setStat(key);
    setLine(lineFor(key));
  };
  const toggle = (key) =>
    setActive((now) => {
      const next = new Set(now);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const matchTonight = () => {
    setFilters({ ...NO_FILTERS, where: player.home ? "home" : "away", rest: Math.min(player.rest ?? 1, 3), similarPace: target.pace != null, similarDefense: target.defense != null });
    setActive(new Set(player.out.filter((n) => names.includes(n))));
  };
  const reset = () => {
    setFilters(NO_FILTERS);
    setActive(new Set());
  };
  const tonight = player.opp ? { label: `${player.home ? "" : "@"}${player.opp}`, opp: player.opp } : null;
  const choices = [
    { label: "Rest", key: "rest", reset: "any", options: [[0, "Back-to-back"], [1, "1 day rest"], [2, "2 days rest"], [3, "3+ days rest"]] },
    { label: "Result", key: "result", reset: "any", options: [["win", "Wins"], ["loss", "Losses"]] },
  ].map((group) => ({
    label: group.label,
    items: group.options.map(([value, label]) => ({
      label,
      selected: filters[group.key] === value,
      count: log.filter((game) => passes(game, { ...filters, [group.key]: value }, target) && [...active].every((name) => game.without.includes(name))).length,
      onClick: () => set(group.key, filters[group.key] === value ? group.reset : value),
    })),
  }));
  choices.unshift({ label: "Matchup", items: [
    { key: "similarDefense", label: `Similar ${info.short} defense · ${api.positionLabel(target.pos || player.pos)}`, title: "Opponent defense within 5 ranks, using the same position for every comparison", available: target.defense != null },
    { key: "similarPace", label: "Similar pace", title: "Opponent pace within 5 ranks; at least 5 prior games", available: target.pace != null },
  ].map((item) => ({
    label: item.label, title: item.title, selected: filters[item.key], disabled: !item.available,
    count: item.available ? log.filter((game) => passes(game, { ...filters, [item.key]: true }, target) && [...active].every((name) => game.without.includes(name))).length : null,
    onClick: () => set(item.key, !filters[item.key]),
  })) });

  return (
    <div className="research">
      <div className="research-main">
        <Glass className="panel panel-main" ref={overviewRef}>
          <StatChips value={stat} onChange={pickStat} />
          <div className="research-hero">
            <PlayerHead player={player} line={line} statLabel={info.label} />
            <Numbers average={avg(values)} median={median(values)} unit={info.short} caption={caption} hits={hits} total={shown.length} line={line} />
          </div>
          <ResearchShortcuts player={player} defenseRank={api.defenseSummary(player, [stat])[0]?.rank} detailsRef={detailsRef} onTabChange={setSideTab} />
          <div className="research-utilities"><PlayerStatus player={player} /><div className="research-actions"><SaveProp player={player} stat={stat} line={line} /><ShareResearch player={player} stat={stat} line={line} games={shown} caption={`${info.short} · ${label}${filtered ? " · Filtered" : ""}`} /></div></div>
          <div className="controls">
            <FilterBar toggleRef={filterToggle} onMore={() => setFiltersOpen(open => !open)} moreOpen={filtersOpen} changed={filterCount} log={log} filters={filters} set={set} tonight={{ opp: player.opp, home: player.home }} />
            <div className="line-row">
              <LineDropdown board={board} line={line} onPick={setLine} values={values} />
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
          </div>
          {filtersOpen && <ResearchFilterPanel
            stat={stat} line={line} target={target} pool={pool} log={log} filters={filters} set={set}
            groups={groups} choices={choices} active={active} onToggle={toggle} onMatch={matchTonight} canMatch={Boolean(player.opp)}
            onReset={reset} changed={filtered} onClose={() => { setFiltersOpen(false); filterToggle.current?.focus(); }}
          />}
          <div className="chart-overview">
            <div className="chart-hit-summary"><span>{label === "season" ? "Season" : label}</span><strong className={shown.length && hits/shown.length>=.6 ? "good" : shown.length && hits/shown.length<=.4 ? "bad" : ""}>{shown.length ? `${Math.round(hits/shown.length*100)}%` : "—"}<small>{hits} of {shown.length}</small></strong></div>
            <WindowCards windows={windows} value={win} onChange={setWin} />
          </div>
          <div className="chart-average-row">Average: <b>{shown.length ? avg(values).toFixed(1) : "—"}</b><span>Median: <b>{shown.length ? median(values) : "—"}</b></span></div>
          <TrendChart games={shown} stat={stat} line={line} league={player.league} player={player} tonight={win === "h2h" ? null : tonight} />
        </Glass>
        <MinutesContext shown={shown} label={label} league={player.league} />
        {desktop && player.opp && <div className="research-analysis" ref={shotRef}>
          <ShotChart playerId={player.id} opp={player.opp} />
          <StartersVs player={player} stat={stat} />
        </div>}
        <Later wait={60}>
          {!desktop && player.opp ? <GradeCard grade={gradeProp(player, stat, line)} unit={info.short} delay={0.04} /> : null}
          {player.opp ? <LikeTonight groups={groups} choices={choices} active={active} onToggle={toggle} onMatch={matchTonight} fits={pool.length} delay={0.05} /> : null}
          {player.opp ? <MatchupSummary player={player} games={log} stat={stat} /> : <LastTen games={log} stat={stat} delay={0.14} />}
        </Later>
        <DepthChart key={`${player.team}:${player.opp}`} player={player} onPick={onPick} />
      </div>
      <aside className="research-side" ref={detailsRef} aria-label="Matchup research" tabIndex={desktop ? 0 : undefined}>
        <Later fallback={<Loading label="Loading the matchup" rows={4} />}>
          <div className="desktop-line-movement"><LineMoves board={board} statLabel={info.label} /></div>
          <SideTabs desktop={desktop} onShooting={() => shotRef.current?.scrollIntoView({block:"start",behavior:"instant"})} beforeBody={<div className="sidebar-grade"><GradeCard compact grade={gradeProp(player, stat, line)} unit={info.short} /></div>} player={player} stat={stat} selectedTab={sideTab} onTabChange={setSideTab} onBack={() => overviewRef.current?.scrollIntoView({ block: "start", behavior: "instant" })} />
        </Later>
      </aside>
    </div>
  );
}

function Watch({ league, onPick }) {
  const list = api.watchToday();
  if (league !== "NBA") return <Empty>NFL numbers aren't connected yet. NBA is live.</Empty>;
  return (
    <Glass className="panel">
      <PanelHead title="Players to watch today" />
      {!list.length && <p className="empty">No team leaders available for today's games.</p>}
      <div className="watch">
        {list.map((p) => (
          <button type="button" className="watch-item" key={p.id} onClick={() => onPick(p.id)}>
            <PlayerPhoto player={p} height={44} />
            <span>
              <strong>{p.name}</strong>
              <small>{p.team} · {p.lead}</small>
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
  const picked = player && player.league === league ? player : null;
  const data = api.usePlayer(picked?.id);
  if (!picked) return <Watch league={league} onPick={onPick} />;
  if (data.status === "loading") return <Loading label={`Loading ${picked.name}`} rows={5} />;
  if (data.status === "error") return <Failed onRetry={data.retry} what={`${picked.name}'s games`} />;
  if (!api.gameLog(picked.id).length) return <Empty>No NBA games for {picked.name} in the last two seasons yet.</Empty>;
  return <><PlayerResearch key={`${picked.id}:${start?.stat || ""}`} player={picked} start={start} onPick={onPick} /><Watch league={league} onPick={onPick} /></>;
}
