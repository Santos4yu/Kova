import * as api from "@/data/api";

export function PlayerStatus({ player, compact = false }) {
  const status = api.playerStatus(player);
  if (compact && !status.listed) return null;
  const tone = /out|suspend/i.test(status.label) ? "status-out" : /question|doubt|day/i.test(status.label) ? "status-question" : "";
  const fetched = status.fetchedAt ? new Date(status.fetchedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : null;
  return <span className={`player-status ${tone}`} title={[status.note, fetched && `ESPN report data fetched ${fetched}`].filter(Boolean).join(" · ")}>
    {status.label}{!compact && fetched && <small>ESPN · data fetched {fetched}</small>}
  </span>;
}
