import { motion, useReducedMotion } from "motion/react";
import { Glass } from "@/components/ui/Glass";
import * as api from "@/data/api";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const price = (n) => (n > 0 ? `+${n}` : `${n}`);

function Side({ side, home, favored }) {
  const reduce = useReducedMotion();
  const t = api.team(side.team);
  return (
    <div className={cn("ml-side", favored && "is-fav")}>
      <span className="ml-badge" style={{ background: t.color }}>
        {side.team}
      </span>
      <span className="ml-team">
        <strong>
          {home ? "@ " : ""}
          {t.name}
        </strong>
        <small>{side.record}</small>
      </span>
      <span className="ml-bar">
        <motion.i initial={reduce ? false : { width: 0 }} animate={{ width: `${side.chance * 100}%` }} transition={soft} />
      </span>
      <span className="ml-chance">{Math.round(side.chance * 100)}%</span>
      <span className="ml-price">{price(side.price)}</span>
    </div>
  );
}

// Tonight's games: each side's price and its chance to win.
export function Moneylines({ league }) {
  const games = api.moneylines(league);
  return (
    <>
      <div className="page-head">
        <h1>Moneylines</h1>
      </div>
      {games.length ? (
        games.map((g, i) => (
          <Glass className="panel ml" key={g.id} delay={i * 0.04}>
            <div className="ml-time">{g.time}</div>
            <Side side={g.away} favored={g.away.chance > g.home.chance} />
            <Side side={g.home} home favored={g.home.chance >= g.away.chance} />
          </Glass>
        ))
      ) : (
        <Glass className="panel">
          <p className="empty">No games tonight.</p>
        </Glass>
      )}
    </>
  );
}
