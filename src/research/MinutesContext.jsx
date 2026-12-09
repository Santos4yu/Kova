import { avg } from "@/lib/utils";

export function MinutesContext({ games, shown }) {
  const season = games.filter((game) => game.current !== false && game.type !== "pre");
  const groups = [["Last 5", games.slice(0, 5)], ["Season", season], ["Games shown", shown]];
  return <section className="minutes-context" aria-label="Playing time context"><strong>Minutes</strong>{groups.map(([label, list]) => {
    const values = list.map((game) => game.min).filter(Number.isFinite);
    return <span key={label}><b>{values.length ? avg(values).toFixed(1) : "—"}</b><small>{label} · {values.length} games</small></span>;
  })}</section>;
}
