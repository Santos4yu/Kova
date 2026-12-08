import { LayoutGroup, motion } from "motion/react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { TeamLogo } from "@/components/ui/TeamLogo";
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

export function PlayerHead({ player, line, statLabel }) {
  const [where, ...time] = player.next.split(" · ");
  return (
    <div className="who">
      <div className="who-copy">
        <p className="who-game">
          <TeamLogo abbr={player.team} league={player.league} size={18} />
          <span>{player.team}</span>
          <span className="who-dot">·</span>
          {player.opp ? (
            <>
              <span>{where.startsWith("@") ? "@" : "vs"}</span>
              <TeamLogo abbr={player.opp} league={player.league} size={18} />
              <span>{player.opp}</span>
              <span className="who-dot">·</span>
              <span>{time.join(" · ")}</span>
            </>
          ) : (
            <span>{player.next}</span>
          )}
        </p>
        <h1>
          {player.name} <small>{player.pos}</small>
        </h1>
        <p className="who-line">
          {statLabel} · <b>Over {line}</b>
        </p>
      </div>
      <PlayerPhoto player={player} height={96} className="who-photo" />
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
