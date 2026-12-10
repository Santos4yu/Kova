import { motion, useReducedMotion } from "motion/react";
import { ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useRef, useState } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { GradeChip } from "@/research/Grade";
import { shotRank } from "@/research/ShotChart";
import { gradeProp } from "@/lib/model";
import { Glass } from "@/components/ui/Glass";
import { Popover } from "@/components/ui/Popover";
import { Empty, Failed, Loading } from "@/components/ui/State";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { NBA_STATS, partsOf, statByKey, valueOf } from "@/data/stats";
import { soft } from "@/lib/motion";
import { cn, easyRank } from "@/lib/utils";
import { SaveProp } from "@/components/ui/SaveProp";
import { MiniChart } from "@/components/ui/MiniChart";
import { PlayerStatus } from "@/components/ui/PlayerStatus";
import { GameStrip } from "@/components/ui/GameStrip";

const STAT_NAMES = { recYds: "Rec yards" };
// What tonight's opponent allows to his position in this stat (defense vs
// position, season rank; 30 = allows the most). Combos average their parts.
function matchupRank(p, stat) {
  const rows = api.matchup(p.opp, p.pos);
  if (!rows) return null;
  const ranks = partsOf(stat).map((k) => rows[k]?.szn?.[1]).filter(Boolean);
  return ranks.length ? Math.round(ranks.reduce((a, b) => a + b, 0) / ranks.length) : null;
}
const rate = (list) => Math.round((list.filter(Boolean).length / list.length) * 100);
const sorters = {
  grade: (a, b) => (b.grade?.score ?? 0) - (a.grade?.score ?? 0),
  rate: (a, b) => rate(b.hits) - rate(a.hits) || rate(b.hits.slice(0, 5)) - rate(a.hits.slice(0, 5)),
  streak: (a, b) => b.streak - a.streak,
  matchup: (a, b) => (b.mrank ?? 0) - (a.mrank ?? 0),
};
const tone = (pct) => (pct >= 70 ? "good" : pct <= 40 ? "bad" : "");

function propReason(row, player) {
  const games = api.gameLog(player.id);
  const recent = games.slice(0, 5);
  const season = games.filter((game) => game.current !== false);
  const average = (list) => (list.reduce((sum, game) => sum + valueOf(game, row.stat), 0) / list.length).toFixed(1);
  const notes = [];
  const defense = player.opp && api.matchup(player.opp, player.pos)?.[row.stat]?.szn;
  if (defense?.[0] != null && defense[1] != null) {
    const position = { G: "guards", F: "forwards", C: "centers" }[player.pos] || "his position";
    notes.push(`${player.opp} allows ${Number(defense[0]).toFixed(1)} ${statByKey(row.stat).label.toLowerCase()} to ${position} per game (matchup rank #${easyRank(defense[1])}, #1 allows most).`);
  }
  if (recent.length && season.length) {
    notes.push(`Last ${recent.length}: ${average(recent)} ${statByKey(row.stat).short} per game; season: ${average(season)} across ${season.length} games.`);
  }
  const headToHead = player.opp ? games.filter((game) => game.opp === player.opp).slice(0, 3) : [];
  if (headToHead.length && notes.length < 2) notes.push(`Averaged ${average(headToHead)} in ${headToHead.length} recent games vs ${player.opp}.`);
  return notes.join(" ");
}

// The filter panel's choices. Defense and shot ranks are the data's (30 =
// allows the most); on screen they read #1 = allows the most.
const NO_FILTER = { stat: "all", dvp: "any", shots: "any", l10: 0 };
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

// Props whose recent games clear tonight's line: hit rate over the last 5
// and 10, the run of games behind it, and how soft the matchup is. Tap one
// to open its research. The filter panel narrows them by stat, defense vs
// position, shot chart and hit rate.
export function Trends({ league, onOpen }) {
  const [sort, setSort] = useState("grade");
  const [filter, setFilter] = useState(NO_FILTER);
  const [open, setOpen] = useState(false);
  const [gameId, setGameId] = useState(null);
  const btnRef = useRef(null);
  const reduce = useReducedMotion();
  const data = api.useTrends();
  // Each row's score and shot read need his games: loaded a few at a time.
  api.usePlayers([...new Set(api.trends(league).map((row) => row.id))]);
  if (league !== "NBA") return <Empty>NFL numbers aren't connected yet. NBA is live.</Empty>;
  if (data.status === "loading") return <Loading label="Loading trends" rows={5} />;
  if (data.status === "error") return <Failed onRetry={data.retry} what="trends" />;
  const coverage = api.trendCoverage();
  const all = api.trends(league).map((row) => {
    const p = api.player(row.id);
    return { ...row, grade: gradeProp(p, row.stat, row.line), mrank: matchupRank(p, row.stat), srank: p.opp ? shotRank(row.id, p.opp, row.stat) : null };
  });
  // Scores need each player's games, which arrive one by one: until they're
  // all in, rows keep the hit-rate order (shown at once) instead of
  // reshuffling on every arrival.
  const scored = all.every((row) => row.grade || !api.player(row.id)?.opp || api.gameLog(row.id).length);
  const selectedGame = api.games().find((game) => game.id === gameId);
  const gameRows = selectedGame ? all.filter((row) => {
    const p = api.player(row.id);
    return (p.team === selectedGame.home.team || p.team === selectedGame.away.team) && p.startsAt === selectedGame.startsAt;
  }) : all;
  const rows = gameRows.filter((row) => fits(row, filter)).sort(sort === "grade" && !scored ? sorters.rate : sorters[sort]);
  const set = (key, value) => setFilter((f) => ({ ...f, [key]: value }));
  // Each choice shows how many props it would leave, with the other filters kept.
  const counted = (key, options) => options.map((o) => ({ ...o, count: gameRows.filter((r) => fits(r, { ...filter, [key]: o.value })).length }));
  const statsHere = NBA_STATS.filter((s) => gameRows.some((r) => r.stat === s.key));
  const active = [
    filter.stat !== "all" && { key: "stat", label: statByKey(filter.stat).label },
    filter.dvp !== "any" && { key: "dvp", label: `Defense: ${DVP.find((d) => d.value === filter.dvp).label}` },
    filter.shots !== "any" && { key: "shots", label: `Shots: ${SHOTS.find((d) => d.value === filter.shots).label}` },
    filter.l10 && { key: "l10", label: `L10 ${filter.l10}%+` },
  ].filter(Boolean);

  return (
    <>
      <GameStrip value={selectedGame ? gameId : null} onChange={setGameId} />
      <div className="page-head">
        <h1>Trends</h1>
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
            onChange={setSort}
          />
          <button ref={btnRef} type="button" className={cn("fbtn", active.length && "is-active", open && "is-open")} aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={15} strokeWidth={2} />
            Filter
            {active.length ? <b className="fbtn-count">{active.length}</b> : null}
          </button>
        </div>
      </div>
      {coverage?.complete === false && <p className="trend-scan-status" role="status">Checking more players · {coverage.checked} of {coverage.total}. This list updates automatically.</p>}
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
            <button type="button" className="btn" onClick={() => setFilter(NO_FILTER)}>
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
      <Glass className="panel panel-list">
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
            {rows.map((row, i) => {
              const p = api.player(row.id);
              const l5 = rate(row.hits.slice(0, 5));
              const l10 = rate(row.hits);
              const label = STAT_NAMES[row.stat] || statByKey(row.stat).label;
              const softD = row.mrank != null && row.mrank >= 21;
              const goodShots = row.srank != null && row.srank >= 19;
              const reason = propReason(row, p);
              const recentGames = api.gameLog(row.id).slice(0, 10);
              const minutes = recentGames.slice(0, 5).filter((game) => Number.isFinite(game.min));
              return (
                <motion.article
                  layout={!reduce}
                  transition={softSpring}
                  className="trend"
                  key={`${row.id}-${row.stat}`}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { ...softSpring, delay: reduce ? 0 : Math.min(i, 12) * 0.03 } }}
                >
                  <button type="button" className="trend-open" aria-label={`Open ${p.name} ${label}`} onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })} />
                  <PlayerPhoto player={p} height={44} />
                  <span className="trend-who">
                    <strong>{p.name}</strong>
                    <small>
                      <b>O {row.line}</b>
                      {label}
                      <span className="trend-game">{p.next}</span>
                      <span className="trend-minutes">{minutes.length ? `${(minutes.reduce((sum, game) => sum + game.min, 0) / minutes.length).toFixed(1)} MIN · last ${minutes.length}` : ""}<PlayerStatus player={p} compact /></span>
                      {softD && <span className="ttag">Soft D #{easyRank(row.mrank)}</span>}
                      {goodShots && <span className="ttag">Good shots</span>}
                    </small>
                  </span>
                  <span className="trend-grade">
                    <small>Kova score</small>
                    {row.grade ? <GradeChip grade={row.grade} /> : !api.gameLog(row.id).length && p.opp ? <i className="grade-wait" aria-label="Score loading" /> : <span aria-label="Score unavailable">—</span>}
                  </span>
                  <span className="trend-rate">
                    <b className={tone(l5)}>{l5}%</b>
                    <small>Last 5 · {row.hits.slice(0, 5).filter(Boolean).length}/5</small>
                  </span>
                  <span className="trend-rate">
                    <b>{row.hits.filter(Boolean).length}<em>/{row.hits.length}</em></b>
                    <small>Last {row.hits.length}{row.streak >= 3 ? ` · ${row.streak} straight` : ""}</small>
                  </span>
                  <span className="trend-dots"><MiniChart games={recentGames} stat={row.stat} line={row.line} status={api.playerLoadState(row.id)} /></span>
                  <ChevronRight size={16} className="trend-go" />
                  {reason && <span className="trend-reason">{reason}</span>}
                  <div className="trend-actions"><SaveProp player={p} stat={row.stat} line={row.line} /></div>
                </motion.article>
              );
            })}
          </>
        ) : all.length ? (
          <div className="state">
            <p className="empty">No props fit these filters.</p>
            <button type="button" className="btn" onClick={() => { setFilter(NO_FILTER); setGameId(null); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <p className="empty">No trends right now. They show up once tonight's PrizePicks lines are posted.</p>
        )}
      </Glass>
    </>
  );
}

const softSpring = soft;
