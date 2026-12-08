import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { demon, goblin, standard as standardIcon } from "@/assets/prizepicks";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ICONS = { standard: standardIcon, goblin, demon };
const NAMES = { standard: "Standard line", goblin: "Goblin", demon: "Demon" };
const fmt = (n) => (Number.isInteger(n) ? n.toFixed(0) : n.toFixed(1));

function Move({ from, to, size = 11 }) {
  const up = to > from;
  return (
    <em className={cn("pp-move", up ? "up" : "down")}>
      {up ? <ArrowUp size={size} strokeWidth={2.6} /> : <ArrowDown size={size} strokeWidth={2.6} />}
      {fmt(Math.abs(to - from))}
    </em>
  );
}

// Tonight's PrizePicks lines for this stat: goblins (lower), the standard
// line, demons (higher). Tap one to check it against his games. The standard
// line shows its move since it opened. The nearest goblin and demon show
// first; "+" opens the rest.
export function LineChips({ board, line, onPick }) {
  const [all, setAll] = useState(false);
  if (!board) return null;
  const goblins = board.goblins.slice().sort((a, b) => a - b);
  const demons = board.demons.slice().sort((a, b) => a - b);
  const extra = Math.max(0, goblins.length - 1) + Math.max(0, demons.length - 1);
  const shownGoblins = all ? goblins : goblins.slice(-1);
  const shownDemons = all ? demons : demons.slice(0, 1);
  const items = [...shownGoblins.map((value) => ({ kind: "goblin", value })), { kind: "standard", value: board.standard }, ...shownDemons.map((value) => ({ kind: "demon", value }))];
  return (
    <div className="pp-lines" role="group" aria-label="PrizePicks lines">
      {items.map((item) => (
        <button
          key={`${item.kind}-${item.value}`}
          type="button"
          className={cn("pp-chip", `pp-${item.kind}`, line === item.value && "is-on")}
          aria-pressed={line === item.value}
          title={`${NAMES[item.kind]} ${fmt(item.value)}`}
          onClick={() => onPick(item.value)}
        >
          <img src={ICONS[item.kind]} alt={NAMES[item.kind]} width="18" height="18" />
          <span>{fmt(item.value)}</span>
          {item.kind === "standard" && board.opened !== board.standard ? <Move from={board.opened} to={board.standard} size={10} /> : null}
        </button>
      ))}
      {extra ? (
        <button type="button" className="pp-chip pp-more" aria-expanded={all} aria-label={all ? "Fewer lines" : `${extra} more lines`} onClick={() => setAll(!all)}>
          {all ? "−" : `+${extra}`}
        </button>
      ) : null}
    </div>
  );
}

// The standard line's moves today for this player and stat (line_moves),
// drawn as steps from when it was posted to now, then listed.
export function LineMoves({ board, statLabel, delay }) {
  const reduce = useReducedMotion();
  if (!board) {
    return (
      <Glass className="panel" delay={delay}>
        <PanelHead title="Line movement" />
        <p className="empty">No PrizePicks line for this stat tonight.</p>
      </Glass>
    );
  }
  const oldestFirst = board.moves.slice().reverse();
  const points = [{ at: board.posted, value: board.opened, label: "Posted" }, ...oldestFirst.map((m) => ({ at: m.at, value: m.to }))];
  const values = points.map((p) => p.value);
  const lo = Math.min(...values) - 1;
  const hi = Math.max(...values) + 1;
  const W = 320;
  const H = 96;
  const x = (i) => (points.length === 1 ? W / 2 : 24 + (i * (W - 48)) / (points.length - 1));
  const y = (v) => 14 + ((hi - v) / (hi - lo)) * (H - 34);
  let path = `M${x(0)} ${y(points[0].value)}`;
  points.slice(1).forEach((p, i) => {
    path += ` H${x(i + 1)} V${y(p.value)}`;
  });
  if (points.length === 1) path = `M24 ${y(points[0].value)} H${W - 24}`;
  return (
    <Glass className="panel" delay={delay}>
      <PanelHead
        title="Line movement"
        aside={
          <span className="aside-team">
            <img src={standardIcon} alt="" width="16" height="16" /> {statLabel}
          </span>
        }
      />
      <div className="lm-now">
        <div>
          <span className="lm-k">Now</span>
          <b>{fmt(board.standard)}</b>
        </div>
        <div>
          <span className="lm-k">Opened</span>
          <b className="lm-open">{fmt(board.opened)}</b>
        </div>
        <div>
          <span className="lm-k">Change</span>
          {board.opened === board.standard ? <b className="lm-flat">Held</b> : <Move from={board.opened} to={board.standard} size={13} />}
        </div>
      </div>
      <svg className="lm-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The standard line through the day">
        <motion.path d={path} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ ...soft, duration: 0.6 }} />
        {points.map((p, i) => (
          <g key={`${p.at}-${i}`}>
            <circle cx={x(i)} cy={y(p.value)} r="4.5" />
            <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" className="lm-v">
              {fmt(p.value)}
            </text>
            <text x={x(i)} y={H - 4} textAnchor="middle" className="lm-t">
              {p.at}
            </text>
          </g>
        ))}
      </svg>
      {board.moves.length ? (
        <div className="lm-list">
          {board.moves.map((m) => (
            <div className="lm-row" key={`${m.at}-${m.to}`}>
              <span className="lm-at">{m.at}</span>
              <span className="lm-fromto">
                {fmt(m.from)} → <b>{fmt(m.to)}</b>
              </span>
              <Move from={m.from} to={m.to} />
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">
          No moves today. It has held at {fmt(board.standard)} since {board.posted}.
        </p>
      )}
      <div className="lm-alts">
        <span className="lm-k">Also tonight</span>
        <div className="lm-alt-list">
          {board.goblins.map((v) => (
            <span key={`g${v}`} className="pp-chip pp-goblin is-static">
              <img src={goblin} alt="Goblin" width="16" height="16" />
              {fmt(v)}
            </span>
          ))}
          {board.demons.map((v) => (
            <span key={`d${v}`} className="pp-chip pp-demon is-static">
              <img src={demon} alt="Demon" width="16" height="16" />
              {fmt(v)}
            </span>
          ))}
        </div>
      </div>
      <div className="lm-checked">Checked {board.checked}</div>
    </Glass>
  );
}
