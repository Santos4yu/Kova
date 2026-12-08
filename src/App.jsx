import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleDollarSign, Search, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { AccountMenu, PALETTES } from "@/components/ui/AccountMenu";
import { ExpandableTabs } from "@/components/ui/ExpandableTabs";
import { SearchBar } from "@/components/ui/SearchBar";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { ease } from "@/lib/motion";
import { Failed, Loading } from "@/components/ui/State";
import { Moneylines } from "@/pages/Moneylines";
import { Research } from "@/pages/Research";
import { Trends } from "@/pages/Trends";

const TABS = [
  { value: "trends", title: "Trends", icon: TrendingUp },
  { value: "research", title: "Research", icon: Search },
  { value: "moneylines", title: "Moneylines", icon: CircleDollarSign },
];

// Palette: picked in the account panel (or ?theme=graphite|ocean|dusk|ember),
// remembered on this device. Graphite is the default; the saved choice uses
// a new key so earlier picks (ocean was the old default) start on graphite.
const PALETTE_KEYS = PALETTES.map((p) => p.value);
function usePalette() {
  const [palette, setPalette] = useState(() => {
    const asked = new URLSearchParams(location.search).get("theme");
    let saved = null;
    try {
      saved = localStorage.getItem("kova_palette_v2");
    } catch {
      /* storage off: the palette just isn't remembered */
    }
    return PALETTE_KEYS.includes(asked) ? asked : PALETTE_KEYS.includes(saved) ? saved : "graphite";
  });
  useEffect(() => {
    document.documentElement.dataset.palette = palette;
    try {
      localStorage.setItem("kova_palette_v2", palette);
    } catch {
      /* storage off */
    }
  }, [palette]);
  return [palette, setPalette];
}

const fromHash = () => {
  const tab = location.hash.replace("#", "");
  return TABS.some((t) => t.value === tab) ? tab : "research";
};

function Logo() {
  return (
    <a className="logo" href="#research" aria-label="Kova home">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect width="32" height="32" rx="9" style={{ fill: "var(--logo)" }} />
        <path d="M11 8.5v15M11 16.5l8.5-8M14.2 13.6l6.3 9.9" fill="none" style={{ stroke: "var(--logo-ink)" }} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>kova</span>
    </a>
  );
}

// The last player opened, remembered on this device.
const savedPlayer = () => {
  try {
    return localStorage.getItem("kova_player");
  } catch {
    return null;
  }
};

export default function App() {
  const [tab, setTab] = useState(fromHash);
  const [league, setLeague] = useState("NBA");
  const [playerId, setPlayerId] = useState(savedPlayer);
  const data = api.useLeague();
  // Trends goes out with tonight's games, not after them.
  useEffect(() => {
    api.prefetchTrends();
  }, []);
  const [start, setStart] = useState(null);
  const reduce = useReducedMotion();
  const [palette, setPalette] = usePalette();

  useEffect(() => {
    const sync = () => setTab(fromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = (next) => {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  const open = (id, from = null) => {
    setPlayerId(id);
    setStart(from);
    try {
      localStorage.setItem("kova_player", id);
    } catch {
      /* storage off */
    }
    const p = api.player(id);
    if (p) setLeague(p.league);
    go("research");
  };
  const search = <SearchBar players={api.players(league)} onSelect={(p) => open(p.id)} placeholder={`Search ${league} players`} />;

  return (
    <div className="app">
      <div className="wallpaper" aria-hidden="true" />
      {api.SAMPLE ? <div className="preview-note">Preview · sample numbers, not live data</div> : null}
      <header className="topbar glass-bar">
        <div className="topbar-in">
          <Logo />
          <div className="topbar-search">{search}</div>
          <div className="topbar-end">
            <Segmented label="League" size="sm" options={["NBA", "NFL"]} value={league} onChange={setLeague} />
            <AccountMenu palette={palette} onPalette={setPalette} />
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={tab}
          className={`page page-${tab}`}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease }}
        >
          {data.status === "loading" && <Loading label="Loading tonight's games" rows={4} />}
          {data.status === "error" && <Failed onRetry={data.retry} what="tonight's games" />}
          {data.status === "ready" && tab === "research" && (
            <>
              <div className="page-search">{search}</div>
              <Research league={league} playerId={playerId} start={start} onPick={(id) => open(id)} />
            </>
          )}
          {data.status === "ready" && tab === "trends" && <Trends league={league} onOpen={open} />}
          {data.status === "ready" && tab === "moneylines" && <Moneylines league={league} />}
        </motion.main>
      </AnimatePresence>

      <div className="dock-wrap">
        <ExpandableTabs tabs={TABS} selected={tab} onChange={go} className="dock glass-float" />
      </div>
    </div>
  );
}
