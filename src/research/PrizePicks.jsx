import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUp, Check, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { demon, goblin, standard as standardIcon } from "@/assets/prizepicks";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Popover } from "@/components/ui/Popover";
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

// Tonight's PrizePicks lines for this stat in one dropdown: goblins (lower),
// the standard line, demons (higher), each with how often he cleared it in
// the games on screen. The button shows the line in use with its icon, and
// the standard line's move since it opened.
export function LineDropdown({ board, line, onPick, values }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  if (!board) return null;
  const items = [
    ...board.goblins.map((value) => ({ kind: "goblin", value })),
    { kind: "standard", value: board.standard },
    ...board.demons.map((value) => ({ kind: "demon", value })),
  ].sort((a, b) => a.value - b.value);
  const current = items.find((item) => item.value === line);
  const moved = board.opened !== board.standard;
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={cn("fbtn pp-btn", current && "is-active", open && "is-open")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="PrizePicks lines"
        onClick={() => setOpen(!open)}
      >
        <img src={ICONS[current?.kind || "standard"]} alt="" width="18" height="18" />
        <span>{current ? fmt(current.value) : fmt(board.standard)}</span>
        {(!current || current.kind === "standard") && moved ? <Move from={board.opened} to={board.standard} size={10} /> : null}
        <ChevronDown size={14} strokeWidth={2} className="fbtn-chev" />
      </button>
      <Popover anchorRef={btnRef} open={open} onClose={() => setOpen(false)} label="PrizePicks lines" width={290}>
        <div className="pop-head">PrizePicks lines</div>
        <div className="pop-list" role="listbox" aria-label="PrizePicks lines">
          {items.map((item) => {
            const hits = values.filter((v) => v > item.value).length;
            const pct = values.length ? Math.round((hits / values.length) * 100) : null;
            const tone = pct === null ? "" : pct >= 60 ? "good" : pct <= 40 ? "bad" : "";
            return (
              <button
                key={`${item.kind}-${item.value}`}
                type="button"
                role="option"
                aria-selected={item.value === line}
                className={cn("pop-item pp-item", item.value === line && "is-on")}
                onClick={() => {
                  onPick(item.value);
                  setOpen(false);
                }}
              >
                <span className="pop-item-l">
                  <img src={ICONS[item.kind]} alt="" width="20" height="20" />
                  <span className="pp-item-name">
                    <b>{fmt(item.value)}</b>
                    <small>{NAMES[item.kind]}</small>
                  </span>
                  {item.kind === "standard" && moved ? <Move from={board.opened} to={board.standard} size={10} /> : null}
                </span>
                <span className={cn("pp-item-rate", tone)}>
                  {hits}/{values.length}
                  {pct !== null ? <small> · {pct}%</small> : null}
                </span>
                <span className="pop-check">{item.value === line ? <Check size={15} strokeWidth={2.4} /> : null}</span>
              </button>
            );
          })}
        </div>
      </Popover>
    </>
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
  const points = [{ at: board.posted || "Open", value: board.opened, label: "Posted" }, ...oldestFirst.map((m) => ({ at: m.at, value: m.to }))];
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
          No moves seen yet. It has held at {fmt(board.standard)}{board.posted ? ` since ${board.posted}` : ""}.
        </p>
      )}
      <div className="lm-alts">
        <span className="lm-k">Also tonight</span>
        <div className="lm-alt-list">
          {!board.goblins.length && !board.demons.length ? <span className="lm-none">No goblins or demons</span> : null}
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
