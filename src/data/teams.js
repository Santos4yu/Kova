// ESPN's logo names for each team (a.espncdn.com/i/teamlogos/<league>/500/<slug>.png,
// the same files the current site uses), with colors for the fallback tag.
const NBA = {
  ATL: ["atl", "#e03a3e"], BOS: ["bos", "#007a33"], BKN: ["bkn", "#2b2b2b"], CHA: ["cha", "#1d1160"], CHI: ["chi", "#ce1141"],
  CLE: ["cle", "#860038"], DAL: ["dal", "#00538c"], DEN: ["den", "#0e2240"], DET: ["det", "#c8102e"], GSW: ["gs", "#1d428a"],
  HOU: ["hou", "#ce1141"], IND: ["ind", "#002d62"], LAC: ["lac", "#c8102e"], LAL: ["lal", "#552583"], MEM: ["mem", "#5d76a9"],
  MIA: ["mia", "#98002e"], MIL: ["mil", "#00471b"], MIN: ["min", "#0c2340"], NOP: ["no", "#0c2340"], NYK: ["ny", "#1d428a"],
  OKC: ["okc", "#007ac1"], ORL: ["orl", "#0077c0"], PHI: ["phi", "#006bb6"], PHX: ["phx", "#1d1160"], POR: ["por", "#e03a3e"],
  SAC: ["sac", "#5a2d81"], SAS: ["sa", "#2b2b2b"], TOR: ["tor", "#ce1141"], UTA: ["utah", "#002b5c"], WAS: ["wsh", "#002b5c"],
};
const NFL = { KC: ["kc", "#e31837"], BUF: ["buf", "#00338d"] };

export function logoOf(abbr, league = "NBA") {
  const table = league === "NFL" ? NFL : NBA;
  const [slug, color] = table[abbr] || [String(abbr || "").toLowerCase(), "#2b2d35"];
  return { src: `https://a.espncdn.com/i/teamlogos/${league.toLowerCase()}/500/${slug}.png`, color };
}

export const headshotOf = (espnId, league = "NBA") => (espnId ? `https://a.espncdn.com/i/headshots/${league.toLowerCase()}/players/full/${espnId}.png` : null);
