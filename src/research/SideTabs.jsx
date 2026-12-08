import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { ease } from "@/lib/motion";
import { DefenseVsPosition, Injuries, OffenseVsDefense } from "@/research/Matchup";
import { ShotChart } from "@/research/ShotChart";

// The matchup column: Matchup (defense vs position, offense vs defense),
// Shooting (the shot chart) and Injuries, one at a time.
export function SideTabs({ player, stat }) {
  const [tab, setTab] = useState("matchup");
  const reduce = useReducedMotion();
  return (
    <div className="side">
      <div className="side-tabs glass">
        <Segmented
          label="Matchup details"
          stretch
          options={[
            { value: "matchup", label: "Matchup" },
            { value: "shooting", label: "Shooting" },
            { value: "injuries", label: "Injuries" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          className="side-body"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease }}
        >
          {tab === "matchup" && (
            <>
              <DefenseVsPosition opp={player.opp} pos={player.pos} stat={stat} />
              <OffenseVsDefense team={player.team} opp={player.opp} />
            </>
          )}
          {tab === "shooting" && <ShotChart playerId={player.id} opp={player.opp} />}
          {tab === "injuries" && <Injuries team={player.team} opp={player.opp} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
