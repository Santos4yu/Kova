import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleDollarSign, Search, TrendingUp, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { ExpandableTabs } from "@/components/ui/ExpandableTabs";
import { SearchBar } from "@/components/ui/SearchBar";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
import { ease } from "@/lib/motion";
import { Moneylines } from "@/pages/Moneylines";
import { Research } from "@/pages/Research";
import { Trends } from "@/pages/Trends";

const TABS = [
  { value: "trends", title: "Trends", icon: TrendingUp },
  { value: "research", title: "Research", icon: Search },
  { value: "moneylines", title: "Moneylines", icon: CircleDollarSign },
];

// Palette: ?theme=ocean|dusk|ember, remembered on this device.
const THEMES = ["ocean", "dusk", "ember"];
function useTheme() {
  const [theme] = useState(() => {
    const asked = new URLSearchParams(location.search).get("theme");
    let saved = null;
    try {
      saved = localStorage.getItem("kova_theme");
      if (THEMES.includes(asked)) localStorage.setItem("kova_theme", asked);
    } catch {
      /* storage off: the palette just isn't remembered */
    }
    return THEMES.includes(asked) ? asked : THEMES.includes(saved) ? saved : "ocean";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}

const fromHash = () => {
  const tab = location.hash.replace("#", "");
  return TABS.some((t) => t.value === tab) ? tab : "research";
};

function Logo() {
  return (
    <a className="logo" href="#research" aria-label="Kova home">
      <img src="/kova-mark.svg" alt="" width="26" height="26" />
      <span>kova</span>
    </a>
  );
}

export default function App() {
  const [tab, setTab] = useState(fromHash);
  const [league, setLeague] = useState("NBA");
  const [playerId, setPlayerId] = useState("nba-brunson");
  const [start, setStart] = useState(null);
  const reduce = useReducedMotion();
  useTheme();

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
    const p = api.player(id);
    if (p) setLeague(p.league);
    go("research");
  };
  const search = <SearchBar players={api.players(league)} onSelect={(p) => open(p.id)} placeholder={`Search ${league} players`} />;

  return (
    <div className="app">
      <div className="wallpaper" aria-hidden="true" />
      <header className="topbar glass-bar">
        <div className="topbar-in">
          <Logo />
          <div className="topbar-search">{search}</div>
          <div className="topbar-end">
            <Segmented label="League" size="sm" options={["NBA", "NFL"]} value={league} onChange={setLeague} />
            <button type="button" className="icon-btn" aria-label="Account">
              <UserRound size={17} strokeWidth={1.8} />
            </button>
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
          {tab === "research" && (
            <>
              <div className="page-search">{search}</div>
              <Research league={league} playerId={playerId} start={start} onPick={(id) => open(id)} />
            </>
          )}
          {tab === "trends" && <Trends league={league} onOpen={open} />}
          {tab === "moneylines" && <Moneylines league={league} />}
        </motion.main>
      </AnimatePresence>

      <div className="dock-wrap">
        <ExpandableTabs tabs={TABS} selected={tab} onChange={go} className="dock glass-float" />
      </div>
    </div>
  );
}
