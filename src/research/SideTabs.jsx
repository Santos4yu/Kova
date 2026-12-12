import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import { ease } from "@/lib/motion";
import * as api from "@/data/api";
import { statByKey } from "@/data/stats";
import { DefenseVsPosition, Injuries, OffenseVsDefense } from "@/research/Matchup";
import { MatchupOdds } from "@/research/MatchupOdds";
import { LineMoves } from "@/research/PrizePicks";
import { ShotChart } from "@/research/ShotChart";
import { StartersVs } from "@/research/StartersVs";

// The matchup column: Matchup (defense vs position, offense vs defense),
// Shooting (the shot chart), Lines (PrizePicks line movement for the picked
// stat) and Injuries, one at a time.
export function SideTabs({ player, stat, selectedTab, onTabChange, onBack, beforeBody, desktop = false, onShooting }) {
  const [localTab, setLocalTab] = useState("matchup");
  const tab = selectedTab ?? localTab;
  const setTab = onTabChange || setLocalTab;
  const reduce = useReducedMotion();
  if (!player.opp) {
    return (
      <div className="side">
        <Glass className="panel">
          <PanelHead title="Matchup" />
          <p className="empty">No upcoming matchup is available yet.</p>
        </Glass>
        <Injuries team={player.team} />
      </div>
    );
  }
  return (
    <div className="side">
      {onBack && <button type="button" className="mobile-back-games research-action" onClick={onBack} aria-label="Back to games"><ChevronLeft size={16} aria-hidden="true" />Games</button>}
      <div className="side-tabs glass">
        <Segmented
          label="Matchup details"
          stretch
          options={[
            { value: "matchup", label: "Matchup" },
            { value: "shooting", label: "Shooting" },
            { value: "lines", label: "Lines" },
            { value: "injuries", label: "Injuries" },
          ].filter(option => !desktop || option.value !== "shooting")}
          value={desktop && tab === "shooting" ? "matchup" : tab}
          onChange={setTab}
        />
        {desktop && <button type="button" className="research-action desktop-shot-jump" onClick={onShooting}>Shot chart ↙</button>}
      </div>
      {beforeBody}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          className="side-body"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease }}
        >
          {(tab === "matchup" || (desktop && tab === "shooting")) && (
            <>
              <MatchupOdds player={player} />
              <DefenseVsPosition key={api.defensePosition(player, stat)} opp={player.opp} pos={api.defensePosition(player, stat)} stat={stat} />
              {!desktop && !statByKey(stat).research && <div className="sidebar-starters"><StartersVs player={player} stat={stat} /></div>}
              <OffenseVsDefense team={player.team} opp={player.opp} />
            </>
          )}
          {!desktop && tab === "shooting" && <ShotChart playerId={player.id} opp={player.opp} />}
          {tab === "lines" && <LineMoves board={api.prizepicks(player.id, stat)} statLabel={statByKey(stat).label} />}
          {tab === "injuries" && <Injuries team={player.team} opp={player.opp} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
