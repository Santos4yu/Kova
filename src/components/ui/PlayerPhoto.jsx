import { useState } from "react";
import { headshotOf, logoOf } from "@/data/teams";
import { cn } from "@/lib/utils";

// The player's cutout photo on a card tinted with his team's color: no
// circle frame. If the photo can't load, a plain silhouette stands in.
export function PlayerPhoto({ player, height = 52, className }) {
  const [failed, setFailed] = useState(false);
  const src = headshotOf(player.espnId, player.league);
  const { color } = logoOf(player.team, player.league);
  const width = Math.round(height * 1.3);
  return (
    <span className={cn("photo", className)} style={{ width, height, "--team": color }}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <svg className="photo-ghost" viewBox="0 0 130 100" aria-hidden="true">
          <circle cx="65" cy="38" r="20" />
          <path d="M22 100c4-24 22-36 43-36s39 12 43 36z" />
        </svg>
      )}
    </span>
  );
}
