import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Shield } from "lucide-react";
import { useRef } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { SaveProp } from "@/components/ui/SaveProp";
import * as api from "@/data/api";
import { statByKey, valueOf } from "@/data/stats";
import { easyRank } from "@/lib/utils";

const PAGE_SIZE = 25;
const COLUMNS = [
  ["grade", "Score"], ["matchup", "Defense"], ["average", "Avg L10"],
  ["difference", "vs Line"], ["l5", "L5"], ["rate", "L10"],
  ["l15", "L15"], ["h2h", "H2H"], ["season", "Season"], ["streak", "Streak"],
];

function record(games, stat, line) {
  const total = games.length;
  const hits = games.filter(game => valueOf(game, stat) > line).length;
  return { hits, total, rate: total ? hits / total : null };
}

export function trendComparison(games, opponent, stat, line) {
  const played = games.filter(game => game.type !== "pre");
  const last10 = played.slice(0, 10);
  const average = last10.length ? last10.reduce((sum, game) => sum + valueOf(game, stat), 0) / last10.length : null;
  return {
    average,
    difference: average == null ? null : average - line,
    l15: last10.length && played.length >= 15 ? record(played.slice(0, 15), stat, line) : null,
    h2h: record(played.filter(game => game.opp === opponent), stat, line),
    season: record(played.filter(game => game.current !== false), stat, line),
  };
}

const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const display = value => value == null ? "—" : format.format(value);
const heat = rate => rate == null ? "" : rate >= 0.7 ? "is-strong" : rate <= 0.45 ? "is-low" : "is-even";
const savedRate = hits => ({ hits: hits.filter(Boolean).length, total: hits.length, rate: hits.filter(Boolean).length / hits.length });

function HitCell({ sample }) {
  return (
    <td className="compare-value compare-form">
      {sample?.total ? (
        <div className={`compare-hit ${heat(sample.rate)}`}>
          <strong>{Math.round(sample.rate * 100)}%</strong>
          <small>{sample.hits}/{sample.total}</small>
          <span className="compare-hit-meter" aria-hidden="true"><i style={{ width: `${sample.rate * 100}%` }} /></span>
        </div>
      ) : <span className="compare-hit compare-no-sample">—</span>}
    </td>
  );
}

export function TrendTable({ rows, page, onPage, sort, ascending, onSort, onOpen }) {
  const scroll = useRef(null);
  const totalPages = Math.ceil(rows.length / PAGE_SIZE);
  const shownPage = Math.min(page, totalPages - 1);
  const first = shownPage * PAGE_SIZE;
  const goToPage = next => {
    onPage(next);
    if (scroll.current) scroll.current.scrollTop = 0;
  };
  return (
    <section className="trend-compare" aria-label="Compare trends">
      <div ref={scroll} className="trend-compare-scroll" role="region" aria-label="Scrollable trends table" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Player &amp; line</th>
              {COLUMNS.map(([key, label], index) => (
                <th key={key} scope="col" className={index >= 4 && index <= 8 ? "compare-form-heading" : undefined} aria-sort={sort === key ? (ascending ? "ascending" : "descending") : undefined}>
                  <button type="button" onClick={() => onSort(key)}>
                    {label}{sort === key && (ascending ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                  </button>
                </th>
              ))}
              <th scope="col">Save</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(first, first + PAGE_SIZE).map(row => {
              const p = api.player(row.id);
              const { average, difference, l15, h2h, season } = row.comparison;
              const rank = row.mrank == null ? null : easyRank(row.mrank);
              return (
                <tr key={`${row.id}-${row.stat}`}>
                  <th scope="row">
                    <button type="button" className="compare-prop" onClick={() => onOpen(row.id, { stat: row.stat, line: row.line })}>
                      <PlayerPhoto player={p} height={36} />
                      <span>
                        <span className="compare-identity"><strong>{p.name}</strong><small>{p.next}</small></span>
                        <span className="compare-line"><b>Over {row.line}</b> {statByKey(row.stat).label}</span>
                      </span>
                    </button>
                  </th>
                  <td className="compare-value">{row.grade ? <span className={`compare-score ${heat(row.grade.score / 100)}`}>{row.grade.score}</span> : "—"}</td>
                  <td className="compare-value">
                    {rank == null ? "—" : (
                      <div className="compare-matchup">
                        <span className={`compare-rank ${rank <= 10 ? "is-strong" : rank > 20 ? "is-low" : "is-even"}`}><Shield size={12} aria-hidden="true" /> #{rank}</span>
                        <small>{p.opp} vs {row.defensePos}</small>
                      </div>
                    )}
                  </td>
                  <td className="compare-value">{display(average)}</td>
                  <td className={`compare-value ${difference > 0 ? "is-strong" : difference < 0 ? "is-low" : ""}`}>
                    {difference != null && difference > 0 ? "+" : ""}{display(difference)}
                  </td>
                  <HitCell sample={savedRate(row.hits.slice(0, 5))} />
                  <HitCell sample={savedRate(row.hits)} />
                  <HitCell sample={l15} />
                  <HitCell sample={h2h} />
                  <HitCell sample={season} />
                  <td className="compare-value">{row.streak || "—"}</td>
                  <td><SaveProp player={p} stat={row.stat} line={row.line} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="trend-compare-footer">
        <span>{first + 1}–{Math.min(first + PAGE_SIZE, rows.length)} of {rows.length} props · Defense #1 allows the most</span>
        {totalPages > 1 && <div className="trend-compare-pages">
          <button type="button" className="btn" aria-label="Previous page" disabled={!shownPage} onClick={() => goToPage(shownPage - 1)}><ChevronLeft size={16} /></button>
          <span>{shownPage + 1} / {totalPages}</span>
          <button type="button" className="btn" aria-label="Next page" disabled={shownPage + 1 >= totalPages} onClick={() => goToPage(shownPage + 1)}><ChevronRight size={16} /></button>
        </div>}
      </div>
    </section>
  );
}
