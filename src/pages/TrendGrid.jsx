// Trends on a laptop or desktop (1024px and wider): one bar of filter
// dropdowns above a dense research grid. Rows show the player, the prop and
// heat-map hit-rate tiles; headers sort; the header row stays in view while
// the page scrolls. Phones keep the cards and the older table (TrendTable).
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { PlayerStatus } from "@/components/ui/PlayerStatus";
import { SaveProp } from "@/components/ui/SaveProp";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { Dropdown } from "@/components/ui/Dropdown";
import * as api from "@/data/api";
import { statByKey } from "@/data/stats";
import { easyRank } from "@/lib/utils";

const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const display = (value) => (value == null ? "—" : format.format(value));
const savedRate = (hits) => ({ hits: hits.filter(Boolean).length, total: hits.length, rate: hits.filter(Boolean).length / hits.length });
// Six steps from deep red (under 30%) to deep green (80%+).
const heatStep = (rate) => (rate >= 0.8 ? 5 : rate >= 0.7 ? 4 : rate >= 0.6 ? 3 : rate >= 0.5 ? 2 : rate >= 0.3 ? 1 : 0);
const time = (iso) => (iso ? new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "");

const COLUMNS = [
  { key: "grade", label: "Score" },
  { key: "matchup", label: "Defense" },
  { key: "average", label: "Avg L10" },
  { key: "difference", label: "Diff" },
  { key: "l5", label: "L5", heat: true },
  { key: "rate", label: "L10", heat: true },
  { key: "l15", label: "L15", heat: true },
  { key: "h2h", label: "H2H", heat: true },
  { key: "season", label: "Season", heat: true },
  { key: "streak", label: "Streak" },
];

function HeatCell({ sample }) {
  if (!sample?.total) return <td className="tg-heat"><span className="tg-chip tg-chip-none">—</span></td>;
  const pct = Math.round(sample.rate * 100);
  return (
    <td className="tg-heat">
      <span className={`tg-chip tg-heat-${heatStep(sample.rate)}`}>
        <strong>{pct}%</strong>
        <small>{sample.hits}/{sample.total}</small>
        <i className="tg-meter" aria-hidden="true"><b style={{ width: `${pct}%` }} /></i>
      </span>
    </td>
  );
}

// The Kova score as a small ring filled to the score, in its tone color.
function ScoreRing({ grade }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className={`tg-ring tone-${grade.tone}`} title={grade.label}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r={r} className="tg-ring-track" />
        <circle cx="18" cy="18" r={r} className="tg-ring-fill" strokeDasharray={`${(grade.score / 100) * c} ${c}`} transform="rotate(-90 18 18)" />
      </svg>
      <b>{grade.score}</b>
    </span>
  );
}

export function TrendFilterBar({ dropdowns }) {
  return (
    <div className="tg-filters" role="group" aria-label="Filter trends">
      {dropdowns.map((d) => <Dropdown key={d.label} {...d} />)}
    </div>
  );
}

export function TrendGrid({ rows, page, onPage, perPage, onPerPage, sort, ascending, onSort, onOpen }) {
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const shownPage = Math.min(page, totalPages - 1);
  const first = shownPage * perPage;
  const goToPage = (next) => {
    onPage(next);
    const box = document.querySelector(".tg-scroll");
    if (box) box.scrollTop = 0;
  };
  return (
    <section className="tg" aria-label="Trends table">
      <div className="tg-scroll" tabIndex={0} role="region" aria-label="Trends rows, scroll for more">
      <table>
        <colgroup>
          <col className="tg-col-player" />
          {COLUMNS.map((c) => <col key={c.key} className={c.heat ? "tg-col-heat" : `tg-col-${c.key}`} />)}
          <col className="tg-col-save" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="tg-player-h">Player</th>
            {COLUMNS.map((c) => (
              <th key={c.key} scope="col" aria-sort={sort === c.key ? (ascending ? "ascending" : "descending") : undefined}>
                <button type="button" onClick={() => onSort(c.key)}>
                  {c.label}
                  {sort === c.key && (ascending ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                </button>
              </th>
            ))}
            <th scope="col"><span className="sr-only">Save</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(first, first + perPage).map((row) => {
            const p = api.player(row.id);
            const { average, difference, l15, h2h, season } = row.comparison;
            const rank = row.mrank == null ? null : easyRank(row.mrank);
            const pct = difference == null || !row.line ? null : Math.round((difference / row.line) * 100);
            const label = statByKey(row.stat).label;
            return (
              <tr key={`${row.id}-${row.stat}`}>
                <th scope="row">
                  <button type="button" className="tg-prop" onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })} aria-label={`Open ${p.name} ${label}`}>
                    <PlayerPhoto player={p} height={44} />
                    <span className="tg-who">
                      <span className="tg-name"><strong>{p.name}</strong><em>{p.pos}</em></span>
                      <span className="tg-line"><b>O {row.line}</b> {label}</span>
                      <span className="tg-game">
                        <TeamLogo abbr={p.team} size={13} />{p.team} {p.home ? "vs" : "@"} {p.opp}
                        {p.startsAt ? <> · {time(p.startsAt)}</> : null}
                        <PlayerStatus player={p} compact />
                      </span>
                    </span>
                  </button>
                </th>
                <td className="tg-num">
                  {row.grade ? <ScoreRing grade={row.grade} /> : "—"}
                </td>
                <td className="tg-def">
                  {rank == null ? "—" : (
                    <span className="tg-def-in">
                      <TeamLogo abbr={p.opp} size={22} />
                      <span>
                        <b className={rank <= 10 ? "is-good" : rank > 20 ? "is-low" : "is-mid"}>Rank #{rank}</b>
                        <small>vs {row.defensePos}</small>
                      </span>
                    </span>
                  )}
                </td>
                <td className="tg-num">{display(average)}</td>
                <td className={`tg-diff ${difference > 0 ? "is-good" : difference < 0 ? "is-low" : ""}`}>
                  {difference == null ? "—" : (
                    <>
                      <b>{difference > 0 ? "+" : ""}{display(difference)}</b>
                      {pct != null ? <small>{pct > 0 ? `${pct}% above` : pct < 0 ? `${-pct}% below` : "at line"}</small> : null}
                    </>
                  )}
                </td>
                <HeatCell sample={savedRate(row.hits.slice(0, 5))} />
                <HeatCell sample={savedRate(row.hits)} />
                <HeatCell sample={l15} />
                <HeatCell sample={h2h} />
                <HeatCell sample={season} />
                <td className="tg-num">{row.streak ? <>{row.streak}<small> straight</small></> : "—"}</td>
                <td className="tg-save"><SaveProp player={p} stat={row.stat} line={row.line} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <footer className="tg-foot">
        <span>{rows.length ? `${first + 1}–${Math.min(first + perPage, rows.length)} of ${rows.length} props` : "No props"} · Defense rank #1 allows the most</span>
        <div className="tg-pages">
          <label className="tg-per">
            Rows
            <select value={perPage} onChange={(e) => { onPerPage(Number(e.target.value)); onPage(0); }}>
              {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" className="btn" aria-label="Previous page" disabled={!shownPage} onClick={() => goToPage(shownPage - 1)}><ChevronLeft size={16} /></button>
          <span>{shownPage + 1} / {totalPages}</span>
          <button type="button" className="btn" aria-label="Next page" disabled={shownPage + 1 >= totalPages} onClick={() => goToPage(shownPage + 1)}><ChevronRight size={16} /></button>
        </div>
      </footer>
    </section>
  );
}
