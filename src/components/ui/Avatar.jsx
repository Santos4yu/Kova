import { cn } from "@/lib/utils";

// Player face: the photo when there is one, else initials. A small team tag
// sits on the corner.
export function Avatar({ name, src, team, color = "#2b2d35", size = 52, className }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
  return (
    <span className={cn("avatar", size < 48 && "avatar-sm", className)} style={{ width: size, height: size }}>
      {src ? <img src={src} alt="" onError={(e) => (e.currentTarget.hidden = true)} /> : <span className="avatar-initials">{initials}</span>}
      {team ? (
        <i className="avatar-team" style={{ background: color }}>
          {team}
        </i>
      ) : null}
    </span>
  );
}
