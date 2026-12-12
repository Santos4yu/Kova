import { Bookmark, CircleDollarSign, Search, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AccountMenu, PALETTES } from "@/components/ui/AccountMenu";
import { ExpandableTabs } from "@/components/ui/ExpandableTabs";
import { SearchBar } from "@/components/ui/SearchBar";
import { Segmented } from "@/components/ui/Segmented";
import * as api from "@/data/api";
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
      <svg className="logo-mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <defs>
          <linearGradient id="kova-tile" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a9cdff" />
            <stop offset="1" stopColor="#5f7fe6" />
          </linearGradient>
          <linearGradient id="kova-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".45" />
            <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#kova-tile)" />
        <rect width="32" height="32" rx="9" fill="url(#kova-sheen)" />
        <path d="M11.5 8.5v15M21.5 8.5 13.6 16l7.9 7.5" fill="none" stroke="#0d1424" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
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
  useEffect(() => {
    if (league !== "NBA") return;
    if (tab === "trends") api.prefetchTrends();
    if (tab === "research" && playerId) api.prefetchPlayer(playerId);
  }, [tab, league, playerId]);
  const [start, setStart] = useState(null);
  const [palette, setPalette] = usePalette();

  useEffect(() => {
    const sync = () => setTab(fromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = useCallback((next) => {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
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

      <div className="workspace-layout">
        <nav className="workspace-nav" aria-label="Workspace">
          <ExpandableTabs tabs={TABS} selected={tab} onChange={go} className="dock glass-float" />
        </nav>

        <main className={`page page-${tab}`}>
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
        </main>
      </div>
    </div>
  );
}
