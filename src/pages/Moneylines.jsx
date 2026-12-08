import { motion, useReducedMotion } from "motion/react";
import { Glass } from "@/components/ui/Glass";
import { TeamLogo } from "@/components/ui/TeamLogo";
import * as api from "@/data/api";
import { soft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const price = (n) => (n == null ? "–" : n > 0 ? `+${n}` : `${n}`);

function Side({ side, home, favored, league }) {
  const reduce = useReducedMotion();
  const t = api.team(side.team);
  return (
    <div className={cn("ml-side", favored && "is-fav")}>
      <TeamLogo abbr={side.team} league={league} size={36} className="ml-logo" />
      <span className="ml-team">
        <strong>
          {home ? "@ " : ""}
          {t.name}
        </strong>
        <small>{side.record || ""}</small>
      </span>
      <span className="ml-bar">
        <motion.i initial={reduce ? false : { width: 0 }} animate={{ width: `${(side.chance ?? 0) * 100}%` }} transition={soft} />
      </span>
      <span className="ml-chance">{side.chance == null ? "–" : `${Math.round(side.chance * 100)}%`}</span>
      <span className="ml-price">{price(side.price)}</span>
    </div>
  );
}

// Today's and tomorrow's games: each side's moneyline (ESPN's listed
// book) and its chance to win with the book's margin taken out.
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
            <Side side={g.away} league={g.league} favored={g.away.chance != null && g.away.chance > g.home.chance} />
            <Side side={g.home} league={g.league} home favored={g.home.chance != null && g.home.chance >= g.away.chance} />
          </Glass>
        ))
      ) : (
        <Glass className="panel">
          <p className="empty">{league === "NBA" ? "No NBA games today or tomorrow." : "NFL numbers aren't connected yet. NBA is live."}</p>
        </Glass>
      )}
    </>
  );
}
