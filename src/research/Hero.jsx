import { LayoutGroup, motion } from "motion/react";
import { Avatar } from "@/components/ui/Avatar";
import { CountUp } from "@/components/ui/CountUp";
import { NBA_STATS } from "@/data/stats";
import { useSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function StatChips({ value, onChange }) {
  const transition = useSpring();
  return (
    <LayoutGroup id="stat-chips">
      <div className="chips" role="tablist" aria-label="Stat">
        {NBA_STATS.map((stat) => {
          const on = stat.key === value;
          return (
            <button key={stat.key} type="button" role="tab" aria-selected={on} className={cn("chip", on && "is-on")} onClick={() => onChange(stat.key)}>
              {on && <motion.span layoutId="chip-fill" className="chip-fill" transition={transition} />}
              <span className="chip-text">{stat.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

export function PlayerHead({ player, teamColor, line, statLabel }) {
  return (
    <div className="who">
      <Avatar name={player.name} src={player.headshot} team={player.team} color={teamColor} size={60} />
      <div className="who-copy">
        <p className="who-game">
          {player.team} · {player.next}
        </p>
        <h1>
          {player.name} <small>{player.pos}</small>
        </h1>
        <p className="who-line">
          {statLabel} · <b>Over {line}</b>
        </p>
      </div>
    </div>
  );
}

export function Numbers({ average, median, unit, caption, hits, total, line }) {
  const pct = total ? Math.round((hits / total) * 100) : 0;
  const tone = pct >= 60 ? "good" : pct <= 40 ? "bad" : "";
  return (
    <div className="numbers">
      <div>
        <div className="big">
          <CountUp value={average} digits={1} ms={520} />
          <small>{unit}</small>
        </div>
        <div className="caption">
          {caption} · Median <b>{median}</b>
        </div>
      </div>
      <div className="record">
        <div className={cn("record-main", tone)}>
          <CountUp value={hits} ms={420} /> of {total}
        </div>
        <div className="caption">
          Over {line} · <CountUp value={pct} ms={420} />%
        </div>
      </div>
    </div>
  );
}
