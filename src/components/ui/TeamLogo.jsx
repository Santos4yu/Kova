import { useState } from "react";
import { logoOf } from "@/data/teams";
import { cn } from "@/lib/utils";

// A team's logo, transparent, at its own shape. If it can't load, a small
// tag in the team's color with its letters.
export function TeamLogo({ abbr, league = "NBA", size = 20, className }) {
  const [failed, setFailed] = useState(false);
  const { src, color } = logoOf(abbr, league);
  if (failed) {
    return (
      <span className={cn("logo-tag", className)} style={{ background: color, height: size, minWidth: size, fontSize: Math.max(7, size * 0.36) }} aria-label={abbr}>
        {abbr}
      </span>
    );
  }
  return <img className={cn("team-logo", className)} src={src} alt={abbr} width={size} height={size} loading="lazy" onError={() => setFailed(true)} />;
}
