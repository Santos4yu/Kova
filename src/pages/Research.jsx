import { useDesktopResearch } from "@/lib/useDesktopResearch";
import { DepthChart } from "@/research/DepthChart";
import { ListOrdered, Minus, Plus, Users, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { Glass, PanelHead } from "@/components/ui/Glass";
import * as api from "@/data/api";
import { usePeriods } from "@/data/usePeriods";
import { fantasyScore, statByKey, valueOf } from "@/data/stats";
import { TrendChart, WindowCards } from "@/research/Chart";
import { FilterBar, NO_FILTERS, passes } from "@/research/Filters";
import { PlayerHead, StatChips } from "@/research/Hero";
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
import { DeskStatTabs, FiltersButton, GameLog, GameOdds, GameOutlook, SideTiles, SupportingStats, WithoutPlayers } from "@/research/Desk";
import { DefenseVsPosition, Injuries, OffenseVsDefense } from "@/research/Matchup";
import { Dropdown } from "@/components/ui/Dropdown";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { cn } from "@/lib/utils";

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
  const raw = api.gameLog(player.id);
  const [stat, setStat] = useState(start?.stat || "pts");
  const lineFor = (key) => api.prizepicks(player.id, key)?.standard ?? api.defaultLine(key, player.id);
  const info = statByKey(stat);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [active, setActive] = useState(() => new Set());
  // Depth-chart filters: teammate id -> "with" (games he played) or
  // "without" (games he sat). Games with no lineup record never match.
  const [lineup, setLineup] = useState(() => new Map());
  const lineupPass = (g) => [...lineup].every(([id, mode]) => (mode === "with" ? g.teamPlayed : g.teamSat)?.includes(id));
  const target = useMemo(() => api.similarityTarget(player, stat), [player, stat]);
  const requested = useMemo(() => {
    if (!info.period) return [];
    const matching = raw.filter(g => passes(g, filters, target) && [...active].every(name => g.without.includes(name)) && lineupPass(g));
    return [...new Set([...raw.slice(0, 10), ...matching.filter((g, index) =>
      index < 15 || g.current !== false || g.opp === player.opp)])];
  }, [raw, filters, target, active, lineup, info.period]);
  const periods = usePeriods(player.id, requested, info.period);
  const log = useMemo(() => {
    if (info.period) return raw.map(g => ({ ...g, ...periods[g.id] }));
    if (stat === "fantasy") return raw.map(g => ({ ...g, fantasy: fantasyScore(g) }));
    return raw;
  }, [raw, periods, info.period, stat]);
  const available = g => !info.research || Number.isFinite(g[stat]);
  const verified = log.filter(available);
  const recent = verified.slice(0, 10);
  const [manual, setLine] = useState(start?.line);
  const reference = info.research && recent.length ? Math.max(.5, Math.floor(avg(recent.map(g => g[stat]))) + .5) : null;
  const line = manual ?? (info.research ? api.prizepicks(player.id, stat)?.standard ?? reference : lineFor(stat));
  const pending = info.period && requested.some(g => !periods[g.id]);
  const [win, setWin] = useState("l10");
  const [sideTab, setSideTab] = useState("matchup");
  const [deskTab, setDeskTab] = useState("matchup");
  const overviewRef = useRef(null);
  const detailsRef = useRef(null);
  const names = useMemo(() => [...new Set(log.flatMap((g) => g.without))], [log]);
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const pool = useMemo(() => {
    let games = log.filter((g) => passes(g, filters, target));
    for (const name of active) games = games.filter((g) => g.without.includes(name));
    return games.filter(lineupPass);
  }, [log, filters, active, lineup, target]);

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
    const values = windowGames[key].filter(available).map((g) => valueOf(g, stat));
    return { key, label, games: values.length, hits: values.filter((v) => v > line).length, avg: avg(values) };
  });
  const shown = windowGames[win].filter(available);
  const values = shown.map((g) => valueOf(g, stat));
  const hits = values.filter((v) => v > line).length;

  const label = { l5: "last 5", l10: "last 10", l15: "last 15", szn: "season", h2h: `vs ${player.opp || "tonight's opponent"}` }[win];
  const filterCount = Object.keys(NO_FILTERS).filter(key => JSON.stringify(filters[key]) !== JSON.stringify(NO_FILTERS[key])).length + active.size + lineup.size;
  const filtered = filterCount > 0;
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
    setLine(undefined);
    if (statByKey(key).research) setFilters(f => ({ ...f, similarDefense: false, defenseRange: [1,30] }));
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
    setLineup(new Map());
  };
  const pickLineup = (id, mode) => setLineup((now) => {
    const next = new Map(now);
    next.get(id) === mode ? next.delete(id) : next.set(id, mode);
    return next;
  });
  // This season's games he and a teammate shared, or the teammate sat.
  const lineupCounts = (id) => {
    const season = log.filter((g) => g.current !== false);
    return { with: season.filter((g) => g.teamPlayed?.includes(id)).length, without: season.filter((g) => g.teamSat?.includes(id)).length };
  };
  // Shortcut buttons beside Save / Share: open a panel further down. The
  // starters panel lives in the Matchup tab on phones, so that tab opens first.
  const jumpTo = (selector, tab) => {
    if (tab) setSideTab(tab);
    let tries = 0;
    const go = () => {
      const target = document.querySelector(selector);
      if (target) target.scrollIntoView({ block: "start", behavior: "smooth" });
      else if (tries++ < 30) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  };
  const lineupChips = lineup.size ? <div className="lineup-chips" aria-label="Lineup filters">
    {[...lineup].map(([id, mode]) => {
      const name = api.player(id)?.name || "Teammate";
      return <button type="button" key={id} className={`lineup-chip is-${mode}`} onClick={() => pickLineup(id, mode)} aria-label={`Remove filter: ${mode} ${name}`}>
        <span>{mode === "with" ? "With" : "Without"}</span> {name}<X size={13} aria-hidden="true" />
      </button>;
    })}
  </div> : null;
  const tonight = player.opp ? { label: `${player.home ? "" : "@"}${player.opp}`, opp: player.opp } : null;
  const choices = [
    { label: "Rest", key: "rest", reset: "any", options: [[0, "Back-to-back"], [1, "1 day rest"], [2, "2 days rest"], [3, "3+ days rest"]] },
    { label: "Result", key: "result", reset: "any", options: [["win", "Wins"], ["loss", "Losses"]] },
  ].map((group) => ({
    label: group.label,
    items: group.options.map(([value, label]) => ({
      label,
      selected: filters[group.key] === value,
      count: log.filter((game) => passes(game, { ...filters, [group.key]: value }, target) && [...active].every((name) => game.without.includes(name)) && lineupPass(game)).length,
      onClick: () => set(group.key, filters[group.key] === value ? group.reset : value),
    })),
  }));
  choices.unshift({ label: "Matchup", items: [
    { key: "similarDefense", label: `Similar ${info.short} defense · ${api.positionLabel(target.pos || player.pos)}`, title: "Opponent defense within 5 ranks, using the same position for every comparison", available: target.defense != null },
    { key: "similarPace", label: "Similar pace", title: "Opponent pace within 5 ranks; at least 5 prior games", available: target.pace != null },
  ].map((item) => ({
    label: item.label, title: item.title, selected: filters[item.key], disabled: !item.available,
    count: item.available ? log.filter((game) => passes(game, { ...filters, [item.key]: true }, target) && [...active].every((name) => game.without.includes(name)) && lineupPass(game)).length : null,
    onClick: () => set(item.key, !filters[item.key]),
  })) });

  if (desktop) {
    const pct = shown.length ? Math.round((hits / shown.length) * 100) : null;
    const opps = [...new Set(log.map((g) => g.opp))].sort((a, b) => (a === player.opp ? -1 : b === player.opp ? 1 : a.localeCompare(b)));
    const count = (test) => log.filter(test).length;
    const seasonNames = { all: "All games", reg: "Regular season", pre: "Preseason", post: "Postseason" };
    const minutes25 = filters.minutes[0] === 25 && filters.minutes[1] === 48;
    const venue = player.opp ? (player.home ? "home" : "away") : null;
    const hasMinutes = log.some((g) => Number.isFinite(g.min) && g.min > 0);
    const [where, ...when] = player.next.split(" · ");
    const panel = !player.opp ? <Glass className="panel"><PanelHead title="Matchup" /><p className="empty">No upcoming matchup is available yet.</p></Glass>
      : deskTab === "matchup" ? <>{!info.research && <GradeCard compact grade={gradeProp(player, stat, line)} unit={info.short} />}<GameOutlook player={player} /></>
      : deskTab === "shooting" ? <ShotChart playerId={player.id} opp={player.opp} />
      : deskTab === "defense" ? <><DefenseVsPosition key={api.defensePosition(player, stat)} opp={player.opp} pos={api.defensePosition(player, stat)} stat={stat} /><OffenseVsDefense team={player.team} opp={player.opp} /></>
      : deskTab === "similar" && !info.research ? <StartersVs player={player} stat={stat} />
      : deskTab === "injuries" ? <Injuries team={player.team} opp={player.opp} />
      : deskTab === "odds" ? <GameOdds player={player} />
      : <GameOutlook player={player} />;
    return (
      <div className="dk-research">
        <div className="dk-main">
          <section className="dk-card dk-top" ref={overviewRef}>
            <header className="dk-head">
              <PlayerPhoto player={player} height={64} className="dk-photo" />
              <div className="dk-id">
                <h1>{player.name} <small>{player.pos}{player.jersey ? ` · #${player.jersey}` : ""}</small></h1>
                <p className="dk-game">
                  <TeamLogo abbr={player.team} league={player.league} size={16} />{player.team}
                  {player.opp ? <><span>{where.startsWith("@") ? "@" : "vs"}</span><TeamLogo abbr={player.opp} league={player.league} size={16} />{player.opp}<span className="dk-dot">·</span>{when.join(" · ")}</> : <span>{player.next}</span>}
                  <PlayerStatus player={player} compact />
                </p>
              </div>
              <div className="dk-head-end">
                {line != null && <div className="dk-line">
                  <LineDropdown board={board} line={line} onPick={setLine} values={values} />
                  <div className="stepper c-line" aria-label="Line">
                    <button type="button" aria-label="Lower the line" onClick={() => setLine(Math.max(0.5, line - 1))}><Minus size={14} /></button>
                    <output>{line}</output>
                    <button type="button" aria-label="Raise the line" onClick={() => setLine(line + 1)}><Plus size={14} /></button>
                  </div>
                </div>}
                {line != null && <><SaveProp player={player} stat={stat} line={line} /><ShareResearch player={player} stat={stat} line={line} games={shown} caption={`${info.short} · ${label}${filtered ? " · Filtered" : ""}`} /></>}
              </div>
            </header>
            <DeskStatTabs player={player} value={stat} onChange={pickStat} />
            {info.research && <div className="stat-source" role="status">
              {info.period && <span>ESPN play-by-play · {shown.length} of {windowGames[win].length} games verified{pending ? " · Checking games…" : ""} · Minutes are full game</span>}
              {stat === "fantasy" && <span>PrizePicks scoring · PTS + 1.2 REB + 1.5 AST + 3 STL + 3 BLK - TO</span>}
              {!board && line != null && <span>{manual == null ? "Research line based on recent average" : "Custom research line"} · No posted line</span>}
            </div>}
            {line == null ? <p className="empty">{pending ? "Checking box scores…" : "No verified results for this stat."}</p> : <>
              <div className="dk-filters">
                <FiltersButton toggleRef={filterToggle} open={filtersOpen} changed={filterCount} onClick={() => setFiltersOpen((o) => !o)} />
                <Dropdown label="Opponent" value={filters.opp} onChange={(v) => set("opp", v)} active={filters.opp !== "all"} display={filters.opp === "all" ? "Opponent" : `vs ${filters.opp}`}
                  options={[{ value: "all", label: "All opponents", count: log.length }, ...opps.map((o) => ({ value: o, label: `vs ${o}`, tag: o === player.opp ? "Tonight" : null, count: count((g) => g.opp === o) }))]} />
                <Dropdown label="Splits" value={filters.where} onChange={(v) => set("where", v)} active={filters.where !== "all"} display={filters.where === "all" ? "Splits" : filters.where === "home" ? "Home" : "Away"}
                  options={[{ value: "all", label: "Home and away", count: log.length }, { value: "home", label: "Home", tag: venue === "home" ? "Tonight" : null, count: count((g) => g.home) }, { value: "away", label: "Away", tag: venue === "away" ? "Tonight" : null, count: count((g) => !g.home) }]} />
                <Dropdown label="Season" value={filters.season} onChange={(v) => set("season", v)} active={filters.season !== "all"} display={filters.season === "all" ? "Season" : seasonNames[filters.season]}
                  options={["all", "reg", "pre", "post"].map((v) => { const n = v === "all" ? log.length : count((g) => g.type === v); return { value: v, label: seasonNames[v], count: n, disabled: v !== "all" && !n }; })} />
                <WithoutPlayers groups={groups} active={active} onToggle={toggle} />
                <span className="dk-quick" role="group" aria-label="Quick filters">
                  {venue && <button type="button" aria-pressed={filters.where === venue} className={cn(filters.where === venue && "is-on")} onClick={() => set("where", filters.where === venue ? "all" : venue)}>{venue === "home" ? "Home" : "Away"}</button>}
                  {hasMinutes && <button type="button" aria-pressed={minutes25} className={cn(minutes25 && "is-on")} onClick={() => set("minutes", minutes25 ? [0, 48] : [25, 48])}>Minutes 25+</button>}
                </span>
              </div>
              {lineupChips}
              {filtersOpen && <ResearchFilterPanel
                stat={stat} line={line} target={target} pool={pool.filter(available)} log={verified} filters={filters} set={set}
                groups={groups} choices={choices} active={active} onToggle={toggle} onMatch={matchTonight} canMatch={Boolean(player.opp)}
                onReset={reset} changed={filtered} onClose={() => { setFiltersOpen(false); filterToggle.current?.focus(); }}
              />}
              <div className="dk-summary">
                <div className="dk-summary-main">
                  <span>{label === "season" ? "Season" : label}</span>
                  <strong className={pct == null ? "" : pct >= 60 ? "good" : pct <= 40 ? "bad" : ""}>{pct == null ? "—" : `${pct}%`}</strong>
                  <small>{hits} of {shown.length} · Avg <b>{shown.length ? avg(values).toFixed(1) : "—"}</b> · Median <b>{shown.length ? median(values) : "—"}</b></small>
                </div>
                <WindowCards windows={windows} value={win} onChange={setWin} />
              </div>
              <TrendChart key={stat} games={shown} stat={stat} line={line} league={player.league} player={player} tonight={win === "h2h" ? null : tonight} height={300} />
            </>}
          </section>
          {line != null && <SupportingStats shown={shown} label={label} league={player.league} />}
          <DepthChart key={`${player.team}:${player.opp}`} player={player} onPick={onPick}
            lineup={lineup} onLineup={pickLineup} counts={lineupCounts}
            summary={lineup.size ? { games: shown.length, hits, label, line, stat: info.short } : null}
            onShowChart={() => overviewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })} />
          {line != null && <GameLog games={pool.filter(available)} stat={stat} line={line} league={player.league} />}
        </div>
        <aside className="dk-side" aria-label="Matchup research">
          <div className="dk-lm"><LineMoves board={board} statLabel={info.label} /></div>
          {player.opp && <SideTiles value={deskTab} onChange={setDeskTab} hidden={info.research ? ["similar"] : []} />}
          <div className="dk-panel">{panel}</div>
        </aside>
      </div>
    );
  }

  return (
    <div className="research">
      <div className="research-main">
        <Glass className="panel panel-main" ref={overviewRef}>
          <div className="research-hero">
            <PlayerHead player={player} line={line} statLabel={info.label} />
            <div className="research-utilities"><PlayerStatus player={player} /><div className="research-actions">
              <button type="button" className="research-action research-jump" onClick={() => jumpTo(".depth-chart")} aria-label="Go to depth chart" title="Depth chart"><ListOrdered size={16} aria-hidden="true" /></button>
              {player.opp && !info.research && <button type="button" className="research-action research-jump" onClick={() => jumpTo(".sv", "matchup")} aria-label="Go to comparable starters" title="Comparable starters"><Users size={16} aria-hidden="true" /></button>}
              {line != null && <><SaveProp player={player} stat={stat} line={line} /><ShareResearch player={player} stat={stat} line={line} games={shown} caption={`${info.short} · ${label}${filtered ? " · Filtered" : ""}`} /></>}</div></div>
          </div>
          <StatChips value={stat} onChange={pickStat} />
          {info.research && <div className="stat-source" role="status">
            {info.period && <span>ESPN play-by-play · {shown.length} of {windowGames[win].length} games verified{pending ? " · Checking games…" : ""} · Minutes are full game</span>}
            {stat === "fantasy" && <span>PrizePicks scoring · PTS + 1.2 REB + 1.5 AST + 3 STL + 3 BLK - TO</span>}
            {!board && line != null && <span>{manual == null ? "Research line based on recent average" : "Custom research line"} · No posted line</span>}
          </div>}
          {line == null ? <p>{pending ? "Checking box scores…" : "No verified results for this stat."}</p> : <>
          <div className="controls">
            <FilterBar toggleRef={filterToggle} onMore={() => setFiltersOpen(open => !open)} moreOpen={filtersOpen} changed={filterCount} log={log} filters={filters} set={set} tonight={{ opp: player.opp, home: player.home }} />
            <div className="line-row">
              <LineDropdown board={board} line={line} onPick={setLine} values={values} />
              <div className="stepper c-line" aria-label="Line">
                <span className="stepper-l">Line</span>
                <button type="button" aria-label="Lower the line" onClick={() => setLine(Math.max(0.5, line - 1))}>
                  <Minus size={15} />
                </button>
                <output>{line}</output>
                <button type="button" aria-label="Raise the line" onClick={() => setLine(line + 1)}>
                  <Plus size={15} />
                </button>
              </div>
              <ResearchShortcuts player={player} defenseRank={api.defenseSummary(player, [stat])[0]?.rank} detailsRef={detailsRef} onTabChange={setSideTab} />
            </div>
          </div>
          {lineupChips}
          {filtersOpen && <ResearchFilterPanel
            stat={stat} line={line} target={target} pool={pool.filter(available)} log={verified} filters={filters} set={set}
            groups={groups} choices={choices} active={active} onToggle={toggle} onMatch={matchTonight} canMatch={Boolean(player.opp)}
            onReset={reset} changed={filtered} onClose={() => { setFiltersOpen(false); filterToggle.current?.focus(); }}
          />}
          <div className="chart-overview">
            <div className="chart-hit-summary"><span>{label === "season" ? "Season" : label}</span><strong className={shown.length && hits/shown.length>=.6 ? "good" : shown.length && hits/shown.length<=.4 ? "bad" : ""}>{shown.length ? `${Math.round(hits/shown.length*100)}%` : "—"}<small>{hits} of {shown.length}</small></strong></div>
            <WindowCards windows={windows} value={win} onChange={setWin} />
          </div>
          <div className="chart-average-row">Average: <b>{shown.length ? avg(values).toFixed(1) : "—"}</b><span>Median: <b>{shown.length ? median(values) : "—"}</b></span></div>
          <TrendChart key={stat} games={shown} stat={stat} line={line} league={player.league} player={player} tonight={win === "h2h" ? null : tonight} />
          </>}
        </Glass>
        <MinutesContext shown={shown} label={label} league={player.league} />
        {desktop && player.opp && <div className="research-analysis" ref={shotRef}>
          <ShotChart playerId={player.id} opp={player.opp} />
          {!info.research && <StartersVs player={player} stat={stat} />}
        </div>}
        <Later wait={60}>
          {!info.research && !desktop && player.opp ? <GradeCard grade={gradeProp(player, stat, line)} unit={info.short} delay={0.04} /> : null}
          {player.opp ? <LikeTonight groups={groups} choices={choices} active={active} onToggle={toggle} onMatch={matchTonight} fits={pool.length} delay={0.05} /> : null}
          {info.research ? null : player.opp ? <MatchupSummary player={player} games={log} stat={stat} /> : <LastTen games={log} stat={stat} delay={0.14} />}
        </Later>
        <DepthChart key={`${player.team}:${player.opp}`} player={player} onPick={onPick}
          lineup={lineup} onLineup={pickLineup} counts={lineupCounts}
          summary={lineup.size ? { games: shown.length, hits, label, line, stat: info.short } : null}
          onShowChart={() => overviewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })} />
      </div>
      <aside className="research-side" ref={detailsRef} aria-label="Matchup research" tabIndex={desktop ? 0 : undefined}>
        <Later fallback={<Loading label="Loading the matchup" rows={4} />}>
          <div className="desktop-line-movement"><LineMoves board={board} statLabel={info.label} /></div>
          <SideTabs desktop={desktop} onShooting={() => shotRef.current?.scrollIntoView({block:"start",behavior:"instant"})} beforeBody={!info.research && <div className="sidebar-grade"><GradeCard compact grade={gradeProp(player, stat, line)} unit={info.short} /></div>} player={player} stat={stat} selectedTab={sideTab} onTabChange={setSideTab} onBack={() => overviewRef.current?.scrollIntoView({ block: "start", behavior: "instant" })} />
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
