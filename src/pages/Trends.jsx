import { Shield, SlidersHorizontal, X } from "lucide-react";
import { memo, useRef, useState, useSyncExternalStore } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { shotRank } from "@/research/ShotChart";
import { gradeProp } from "@/lib/model";
import { Glass } from "@/components/ui/Glass";
import { Popover } from "@/components/ui/Popover";
import { Empty, Failed, Loading } from "@/components/ui/State";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { NBA_STATS, statByKey, valueOf } from "@/data/stats";
import { trendNotes } from "@/lib/trend-notes";
import { cn, easyRank } from "@/lib/utils";
import { SaveProp } from "@/components/ui/SaveProp";
import { MiniChart } from "@/components/ui/MiniChart";
import { PlayerStatus } from "@/components/ui/PlayerStatus";
import { GameStrip } from "@/components/ui/GameStrip";
import { TrendTable, trendComparison } from "@/pages/TrendTable";
import { TrendFilterBar, TrendGrid } from "@/pages/TrendGrid";
import { tonightContext } from "@/lib/trend-context";

const STAT_NAMES = { recYds: "Rec yards" };
const rate = (list) => Math.round((list.filter(Boolean).length / list.length) * 100);
const wideLayout = window.matchMedia("(min-width: 1024px)");
function subscribeLayout(listener) {
  wideLayout.addEventListener("change", listener);
  return () => wideLayout.removeEventListener("change", listener);
}
const sorters = {
  rate: (a, b) => rate(b.hits) - rate(a.hits) || rate(b.hits.slice(0, 5)) - rate(a.hits.slice(0, 5)),
  streak: (a, b) => b.streak - a.streak,
};
const tone = (pct) => (pct >= 70 ? "good" : pct <= 40 ? "bad" : "");

// The filter panel's choices. Defense and shot ranks are the data's (30 =
// allows the most); on screen they read #1 = allows the most.
const NO_FILTER = { stat: "all", dvp: "any", shots: "any", l10: 0, team: "all", pos: "all", tonight: "any" };
const TONIGHT = [
  { value: "any", label: "Anything" },
  { value: "teammate", label: "Teammate out", test: (c) => c?.teammate },
  { value: "minutes", label: "Minutes up", test: (c) => c?.minutes },
  { value: "b2b", label: "Back-to-back", test: (c) => c?.rest === 0 },
  { value: "rested", label: "2+ days rest", test: (c) => c?.rest >= 2 },
];
const DVP = [
  { value: "any", label: "Any" },
  { value: "top10", label: "Top 10 soft", min: 21 },
  { value: "top5", label: "Top 5 soft", min: 26 },
];
const SHOTS = [
  { value: "any", label: "Any" },
  { value: "good", label: "Above average", min: 15.5 },
  { value: "great", label: "Soft spots", min: 19 },
];
const L10 = [
  { value: 0, label: "Any" },
  { value: 70, label: "70%+" },
  { value: 80, label: "80%+" },
  { value: 90, label: "90%+" },
];
function fits(row, f) {
  if (f.stat !== "all" && row.stat !== f.stat) return false;
  if (f.dvp !== "any" && !(row.mrank >= DVP.find((d) => d.value === f.dvp).min)) return false;
  if (f.shots !== "any" && !(row.srank >= SHOTS.find((d) => d.value === f.shots).min)) return false;
  if (f.l10 && rate(row.hits) < f.l10) return false;
  if (f.team && f.team !== "all" && api.player(row.id)?.team !== f.team) return false;
  if (f.pos && f.pos !== "all" && api.player(row.id)?.pos !== f.pos) return false;
  if (f.tonight && f.tonight !== "any" && !TONIGHT.find((t) => t.value === f.tonight)?.test(row.context)) return false;
  return true;
}

function Chips({ options, value, onChange }) {
  return (
    <div className="fchips">
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={cn("fchip", value === o.value && "is-on")} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count != null ? <small>{o.count}</small> : null}
        </button>
      ))}
    </div>
  );
}

// A trend: the player large and clear (photo with his team's logo), the prop,
// his record against the line with the last ten as bars, then one row of
// badges (Kova score, last 5, streak, the matchup, his status) and two lines
// of why. Compact on purpose (owner, Dec 12: "complete trends redesign,
// compact, with the information we need ... player well visible, clear
// picture and badges").
const TrendCard = memo(function TrendCard({row,onOpen}) {
  const p = api.player(row.id);
  const l5 = rate(row.hits.slice(0, 5));
  const l10 = rate(row.hits);
  const made = row.hits.filter(Boolean).length;
  const label = STAT_NAMES[row.stat] || statByKey(row.stat).label;
  const defenseTone = row.mrank >= 21 ? "soft" : row.mrank <= 10 ? "tough" : "average";
  const defenseText = { soft: "Soft", tough: "Tough", average: "Average" }[defenseTone];
  const { reason, recentGames, minutes } = row;
  const avgMin = minutes.length ? (minutes.reduce((sum, game) => sum + game.min, 0) / minutes.length).toFixed(1) : null;
  return (
    <article className="tcard" key={`${row.id}-${row.stat}`}>
      <button type="button" className="tcard-open" aria-label={`Open ${p.name} ${label}`} onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })} />
      <div className="tcard-top">
        <span className="tcard-photo">
          <PlayerPhoto player={p} height={58} />
          <span className="tcard-team" aria-hidden="true"><TeamLogo abbr={p.team} league={p.league} size={16} /></span>
        </span>
        <span className="tcard-who">
          <span className="tcard-name"><strong>{p.name}</strong><PlayerStatus player={p} compact /></span>
          <span className="tcard-prop"><b>O {row.line}</b> {label}</span>
          <small title={avgMin ? `${avgMin} minutes a game, last ${minutes.length}` : undefined}>{p.next}</small>
        </span>
        <span className="tcard-record">
          <b className={tone(l10)}>{made}<em>/{row.hits.length}</em></b>
          <span className="tcard-bars"><MiniChart games={recentGames} stat={row.stat} line={row.line} /></span>
          {row.streak >= 3 ? <small className="tcard-streak"><b>{row.streak}</b> straight</small> : null}
        </span>
      </div>
      <div className="tcard-badges">
        {row.grade ? <span className={cn("tbadge tbadge-score", `tone-${row.grade.tone}`)} title={row.grade.label}>Score <b>{row.grade.score}</b></span> : null}
        <span className={cn("tbadge", tone(l5))}>L5 <b>{l5}%</b></span>
        {row.mrank != null ? <span className={`tbadge tbadge-def is-${defenseTone}`} title={`Season defense vs ${row.defensePos} · #1 allows the most`}>
          <Shield aria-hidden="true" size={11} />{p.opp} {defenseText} #{easyRank(row.mrank)} vs {row.defensePos}
        </span> : null}
        <span className="tcard-save"><SaveProp player={p} stat={row.stat} line={row.line} /></span>
      </div>
      {reason ? <p className="tcard-note">{reason}</p> : null}
    </article>
  );
});


// Props whose recent games clear tonight's line: hit rate over the last 5
// and 10, the run of games behind it, and how soft the matchup is. Tap one
// to open its research. The filter panel narrows them by stat, defense vs
// position, shot chart and hit rate.
export function Trends({ league, onOpen }) {
  const [sort, setSort] = useState("grade");
  const [ascending, setAscending] = useState(false);
  const [selectedView, setView] = useState(null);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const wide = useSyncExternalStore(subscribeLayout, () => wideLayout.matches);
  const view = selectedView || (wide ? "table" : "cards");
  const [filter, setFilter] = useState(NO_FILTER);
  const [open, setOpen] = useState(false);
  const [gameId, setGameId] = useState(null);
  const btnRef = useRef(null);
  const derived = useRef(new Map());
  const data = api.useTrends();
  if (league !== "NBA") return <Empty>NFL numbers aren't connected yet. NBA is live.</Empty>;
  if (data.status === "loading") return <Loading label="Loading trends" rows={5} />;
  if (data.status === "error") return <Failed onRetry={data.retry} what="trends" />;
  const coverage = api.trendCoverage();
  const all = api.trends(league).map((row) => {
    const p = api.player(row.id);
    const key = `${row.id}:${row.stat}:${row.line}`;
    const inputs = api.trendInputs(row.id);
    const profile = api.trendProfile(row.id);
    const cached = derived.current.get(key);
    const status = api.playerLoadState(row.id);
    if (cached?.row === row && cached.league === inputs.league && cached.profile === profile && cached.player === inputs.player && cached.status === status) return cached.view;
    let details = cached?.details;
    if (!cached || cached.league !== inputs.league || cached.profile !== profile || cached.player !== inputs.player) {
      const games = profile?.games || api.gameLog(row.id);
      const recentGames = games.slice(0,10);
      const position = api.defensePosition(p,row.stat);
      const defense = api.defenseSummary(p,[row.stat])[0];
      const badgePosition = { G:"Guards", F:"Forwards", C:"Centers" }[position] || api.positionLabel(position);
      details = { grade:gradeProp(p,row.stat,row.line,profile), mrank:defense.rank != null && defense.teams === 30 ? easyRank(defense.rank) : null, defensePos:badgePosition, srank:p.opp?shotRank(row.id,p.opp,row.stat,profile):null,
        comparison:trendComparison(games,p.opp,row.stat,row.line),
        context:tonightContext({games:games.filter(g=>g.type!=="pre"),out:p.out,stat:row.stat,line:row.line,rest:api.restDays(p.team)}),
        reason:trendNotes({player:{...p,pos:api.positionLabel(position)},stat:row.stat,games,defense}), recentGames, minutes:recentGames.slice(0,5).filter(g=>Number.isFinite(g.min)) };
      if (derived.current.size > 1000) derived.current.clear();
    }
    const view = {...row,...details};
    derived.current.set(key,{...inputs,profile,details,row,view,status});
    return view;
  });
  // Show the highest available scores immediately; pending scores remain below them.
  const selectedGame = api.games().find((game) => game.id === gameId);
  const gameRows = selectedGame ? all.filter((row) => {
    const p = api.player(row.id);
    return (p.team === selectedGame.home.team || p.team === selectedGame.away.team) && p.startsAt === selectedGame.startsAt;
  }) : all;
  const metric = (row) => {
    if (sort === "grade") return row.grade?.score;
    if (sort === "matchup") return row.mrank;
    if (sort === "l5") return rate(row.hits.slice(0, 5));
    const value = row.comparison[sort];
    return typeof value === "object" ? value?.rate : value;
  };
  const rows = gameRows.filter((row) => fits(row, filter)).sort((a, b) => {
    if (sort === "rate" || sort === "streak") return sorters[sort](a, b) * (ascending ? -1 : 1);
    const left = metric(a);
    const right = metric(b);
    if (left == null || right == null) return Number(right != null) - Number(left != null);
    return (ascending ? left - right : right - left);
  });
  const chooseSort = (key, toggle = false) => {
    setAscending(toggle && key === sort && !ascending);
    setSort(key);
    setPage(0);
  };
  const clearFilters = () => { setFilter(NO_FILTER); setPage(0); };
  const chooseGame = (id) => { setGameId(id); setPage(0); };
  const set = (key, value) => { setFilter((f) => ({ ...f, [key]: value })); setPage(0); };
  // Each choice shows how many props it would leave, with the other filters kept.
  const counted = (key, options) => options.map((o) => ({ ...o, count: gameRows.filter((r) => fits(r, { ...filter, [key]: o.value })).length }));
  const statsHere = NBA_STATS.filter((s) => gameRows.some((r) => r.stat === s.key));
  const active = [
    filter.stat !== "all" && { key: "stat", label: statByKey(filter.stat).label },
    filter.dvp !== "any" && { key: "dvp", label: `Defense: ${DVP.find((d) => d.value === filter.dvp).label}` },
    filter.shots !== "any" && { key: "shots", label: `Shots: ${SHOTS.find((d) => d.value === filter.shots).label}` },
    filter.l10 && { key: "l10", label: `L10 ${filter.l10}%+` },
    filter.team !== "all" && { key: "team", label: `Team: ${filter.team}` },
    filter.pos !== "all" && { key: "pos", label: `Position: ${filter.pos}` },
    filter.tonight !== "any" && { key: "tonight", label: TONIGHT.find((t) => t.value === filter.tonight)?.label },
  ].filter(Boolean);
  if (wide && view === "table") {
    const teams = [...new Set(gameRows.map((r) => api.player(r.id)?.team).filter(Boolean))].sort();
    const SORTS = [["grade", "Score"], ["rate", "Hit rate L10"], ["l5", "Hit rate L5"], ["season", "Hit rate season"], ["difference", "Diff vs line"], ["streak", "Streak"], ["matchup", "Matchup"]];
    const dropdowns = [
      { label: "Stat", value: filter.stat, onChange: (v) => set("stat", v), active: filter.stat !== "all", display: filter.stat === "all" ? "All stats" : statByKey(filter.stat).label,
        options: counted("stat", [{ value: "all", label: "All stats" }, ...statsHere.map((s) => ({ value: s.key, label: s.label }))]) },
      { label: "Games", value: gameId || "all", onChange: (v) => chooseGame(v === "all" ? null : v), active: Boolean(selectedGame),
        display: selectedGame ? `${selectedGame.away.team} @ ${selectedGame.home.team}` : "All games",
        options: [{ value: "all", label: "All games", count: all.length }, ...api.games().map((g) => ({ value: g.id, label: `${g.away.team} @ ${g.home.team}` }))] },
      { label: "Teams", value: filter.team, onChange: (v) => set("team", v), active: filter.team !== "all", display: filter.team === "all" ? "All teams" : filter.team,
        options: counted("team", [{ value: "all", label: "All teams" }, ...teams.map((t) => ({ value: t, label: t }))]) },
      { label: "Position", value: filter.pos, onChange: (v) => set("pos", v), active: filter.pos !== "all", display: filter.pos === "all" ? "Position" : { G: "Guards", F: "Forwards", C: "Centers" }[filter.pos],
        options: counted("pos", [{ value: "all", label: "All positions" }, { value: "G", label: "Guards" }, { value: "F", label: "Forwards" }, { value: "C", label: "Centers" }]) },
      { label: "Hit rate, last 10", value: filter.l10, onChange: (v) => set("l10", v), active: Boolean(filter.l10), display: filter.l10 ? `L10 ${filter.l10}%+` : "Hit rate min",
        options: counted("l10", L10) },
      { label: "Defense vs position", value: filter.dvp, onChange: (v) => set("dvp", v), active: filter.dvp !== "any", display: filter.dvp === "any" ? "Defense" : DVP.find((d) => d.value === filter.dvp).label,
        options: counted("dvp", DVP) },
      { label: "Tonight", value: filter.tonight, onChange: (v) => set("tonight", v), active: filter.tonight !== "any", display: filter.tonight === "any" ? "Tonight" : TONIGHT.find((t) => t.value === filter.tonight).label,
        options: counted("tonight", TONIGHT) },
      { label: "Shot chart", value: filter.shots, onChange: (v) => set("shots", v), active: filter.shots !== "any", display: filter.shots === "any" ? "Shot chart" : SHOTS.find((d) => d.value === filter.shots).label,
        options: counted("shots", SHOTS) },
      { label: "Sort", value: sort, onChange: (v) => chooseSort(v), active: false, display: `Sort: ${(SORTS.find(([k]) => k === sort) || SORTS[0])[1]}`,
        options: SORTS.map(([value, label]) => ({ value, label })) },
    ];
    return (
      <>
        <section className="tg-dash" aria-label="Trends controls">
          <div className="tg-head">
            <div className="trends-heading">
              <h1>Trends</h1>
              {coverage?.complete === false && <span role="status">Checking players · {coverage.checked} of {coverage.total}</span>}
              {coverage?.complete && coverage.updated && <span>Updated {new Date(coverage.updated).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
            </div>
            <TrendFilterBar dropdowns={dropdowns} />
            {active.length ? <button type="button" className="tg-clear" onClick={clearFilters}>Clear <X size={13} aria-hidden="true" /></button> : null}
          </div>
          <div className="tg-strip-row">
            <GameStrip value={selectedGame ? gameId : null} onChange={chooseGame} />
            <Segmented className="trend-view" label="Trends view" size="sm" options={[{ value: "table", label: "Table" }, { value: "cards", label: "Cards" }]} value={view} onChange={setView} />
          </div>
        </section>
        {rows.length ? (
          <TrendGrid rows={rows} page={page} onPage={setPage} perPage={perPage} onPerPage={setPerPage} sort={sort} ascending={ascending} onSort={(key) => chooseSort(key, true)} onOpen={onOpen} />
        ) : (
          <Glass className="panel panel-list">
            {all.length ? (
              <div className="state">
                <p className="empty">No props fit these filters.</p>
                <button type="button" className="btn" onClick={() => { clearFilters(); chooseGame(null); }}>Clear filters</button>
              </div>
            ) : <p className="empty">No trends right now. They show up once tonight's PrizePicks lines are posted.</p>}
          </Glass>
        )}
      </>
    );
  }

  return (
    <>
      <section className="trends-dashboard" aria-label="Trends controls">
        <div className="page-head trends-head">
          <div className="trends-heading">
            <h1>Trends</h1>
            {coverage?.complete === false && <span role="status">Checking players · {coverage.checked} of {coverage.total}</span>}
            {coverage?.complete && coverage.updated && <span>Updated {new Date(coverage.updated).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
          </div>
          <Segmented className="trend-view" label="Trends view" size="sm" options={[{ value: "table", label: "Table" }, { value: "cards", label: "Cards" }]} value={view} onChange={setView} />
          <div className="trend-tools">
            <Segmented
              label="Sort"
              size="sm"
              options={[
                { value: "grade", label: "Score" },
                { value: "rate", label: "Hit rate" },
                { value: "streak", label: "Streak" },
                { value: "matchup", label: "Matchup" },
              ]}
              value={sort}
              onChange={key => chooseSort(key)}
            />
            <button ref={btnRef} type="button" className={cn("fbtn", active.length && "is-active", open && "is-open")} aria-expanded={open} onClick={() => setOpen(!open)}>
              <SlidersHorizontal size={15} strokeWidth={2} />
              Filter
              {active.length ? <b className="fbtn-count">{active.length}</b> : null}
            </button>
          </div>
        </div>
        <GameStrip value={selectedGame ? gameId : null} onChange={chooseGame} />
      </section>
      <Popover anchorRef={btnRef} open={open} onClose={() => setOpen(false)} label="Filter trends" width={360}>
        <div className="more">
          <div className="more-row">
            <div className="more-l">Stat</div>
            <Chips
              options={counted("stat", [{ value: "all", label: "All" }, ...statsHere.map((s) => ({ value: s.key, label: s.label }))])}
              value={filter.stat}
              onChange={(v) => set("stat", v)}
            />
          </div>
          <div className="more-row">
            <div className="more-l">
              Defense vs position <span>allows the most</span>
            </div>
            <Chips options={counted("dvp", DVP)} value={filter.dvp} onChange={(v) => set("dvp", v)} />
          </div>
          <div className="more-row">
            <div className="more-l">
              Shot chart <span>points and 3-pointers</span>
            </div>
            <Chips options={counted("shots", SHOTS)} value={filter.shots} onChange={(v) => set("shots", v)} />
          </div>
          <div className="more-row">
            <div className="more-l">Hit rate, last 10</div>
            <Chips options={counted("l10", L10)} value={filter.l10} onChange={(v) => set("l10", v)} />
          </div>
          <div className="more-foot">
            <span>
              <b>{rows.length}</b> of {gameRows.length} props
            </span>
            <button type="button" className="btn" onClick={clearFilters}>
              Reset
            </button>
            <button type="button" className="btn btn-accent" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      </Popover>
      {active.length ? (
        <div className="trend-active">
          {active.map((a) => (
            <button key={a.key} type="button" className="fchip is-on" onClick={() => set(a.key, NO_FILTER[a.key])} aria-label={`Remove ${a.label}`}>
              {a.label}
              <X size={13} />
            </button>
          ))}
        </div>
      ) : null}
      {view === "table" && rows.length ? (
        <TrendTable rows={rows} page={page} onPage={setPage} sort={sort} ascending={ascending} onSort={key => chooseSort(key, true)} onOpen={onOpen} />
      ) : <Glass className="panel panel-list">
        {rows.length ? (
          <>
            <div className="trend-cols" aria-hidden="true">
              <span />
              <span style={{ textAlign: "left" }}>Player</span>
              <span>Score</span>
              <span>L5</span>
              <span>L10</span>
              <span className="trend-cols-dots">Last 10</span>
              <span className="trend-cols-go" />
            </div>
            {rows.map(row => <TrendCard key={`${row.id}-${row.stat}`} row={row} onOpen={onOpen} />)}
          </>
        ) : all.length ? (
          <div className="state">
            <p className="empty">No props fit these filters.</p>
            <button type="button" className="btn" onClick={() => { clearFilters(); chooseGame(null); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <p className="empty">No trends right now. They show up once tonight's PrizePicks lines are posted.</p>
        )}
      </Glass>}
    </>
  );
}
