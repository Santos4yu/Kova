import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bookmark, CircleDollarSign, Search, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import { Saved } from "@/pages/Saved";

const TABS = [
  { value: "trends", title: "Trends", icon: TrendingUp },
  { value: "research", title: "Research", icon: Search },
  { value: "moneylines", title: "Moneylines", icon: CircleDollarSign },
  { value: "saved", title: "Saved", icon: Bookmark },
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
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <path fill="currentColor" d="M4 4h6v24H4zM13 15 23 4h8L20 16l11 12h-8L13 17z" />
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

  const go = useCallback((next) => {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [reduce]);
  const open = useCallback((id, from = null) => {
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
  }, [go]);
  const search = <SearchBar players={api.players(league)} onSelect={(p) => open(p.id)} placeholder={`Search ${league} players`} />;

  return (
    <div className="app">
      <div className="wallpaper" aria-hidden="true" />
      {api.SAMPLE ? <div className="preview-note">Preview · sample numbers, not live data</div> : null}
      <header className="topbar glass-bar">
        <div className="topbar-in">
          <Logo />
          <div className="topbar-end">
            <Segmented className="header-league" label="League" size="sm" options={["NBA", "NFL"]} value={league} onChange={setLeague} />
            <AccountMenu palette={palette} onPalette={setPalette} />
          </div>
        </div>
      </header>

      <div className="workspace-nav">
        <ExpandableTabs tabs={TABS} selected={tab} onChange={go} className="dock glass-float" />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={tab}
          className={`page page-${tab}`}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease }}
        >
          <div className="page-player-search">{search}</div>
          {data.status === "loading" && <Loading label="Loading tonight's games" rows={4} />}
          {data.status === "error" && <Failed onRetry={data.retry} what="tonight's games" />}
          {data.status === "ready" && tab === "research" && (
            <>
              <Research league={league} playerId={playerId} start={start} onPick={(id) => open(id)} />
            </>
          )}
          {data.status === "ready" && tab === "trends" && <Trends league={league} onOpen={open} />}
          {data.status === "ready" && tab === "moneylines" && <Moneylines league={league} />}
          {data.status === "ready" && tab === "saved" && <Saved onOpen={open} />}
        </motion.main>
      </AnimatePresence>

    </div>
  );
}
