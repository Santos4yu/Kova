// From the current site (components/ui/action-search-bar.tsx): the player
// search with recent searches, arrow-key picking and Ctrl/⌘ K. Kova feeds it
// straight from its data instead of window events.
import { Command as CommandPrimitive } from "cmdk";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { ease } from "@/lib/motion";

const RECENT_KEY = "kova_recent_players_v1";

function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(saved) ? saved.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(entry) {
  const next = [entry, ...loadRecent().filter((item) => item.id !== entry.id)].slice(0, 5);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* private mode: recent searches just aren't kept */
  }
  return next;
}

export function SearchBar({ players, onSelect, placeholder = "Search a player" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState(loadRecent);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const away = (event) => rootRef.current && !rootRef.current.contains(event.target) && setOpen(false);
    const shortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", shortcut);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", shortcut);
    };
  }, []);

  const typed = query.trim().toLowerCase();
  const entries = useMemo(() => {
    if (!typed) return recent;
    return players.filter((p) => `${p.name} ${p.team}`.toLowerCase().includes(typed)).slice(0, 8);
  }, [players, recent, typed]);

  const pick = (entry) => {
    setRecent(saveRecent(entry));
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
    onSelect(entry);
  };

  return (
    <div className="search" ref={rootRef} data-open={open || undefined}>
      <CommandPrimitive shouldFilter={false} loop>
        <div className="search-field">
          <Search size={17} strokeWidth={1.8} aria-hidden="true" />
          <CommandPrimitive.Input
            ref={inputRef}
            value={query}
            onValueChange={setQuery}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                inputRef.current?.blur();
              }
            }}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            aria-label="Search players"
          />
          <kbd aria-hidden="true">⌘K</kbd>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              className="search-pop glass-float"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
              transition={{ duration: reduceMotion ? 0 : 0.16, ease }}
            >
              <div className="search-heading">{typed ? "Players" : "Recent"}</div>
              <CommandPrimitive.List className="search-list">
                {entries.map((entry) => (
                  <CommandPrimitive.Item key={entry.id} value={entry.id} onSelect={() => pick(entry)} className="search-item">
                    <PlayerPhoto player={entry} height={36} />
                    <span className="search-copy">
                      <strong>{entry.name}</strong>
                      <small>
                        {entry.team} · {entry.position}
                        {entry.next ? ` · ${entry.next}` : ""}
                      </small>
                    </span>
                    <TeamLogo abbr={entry.team} league={entry.league} size={22} />
                  </CommandPrimitive.Item>
                ))}
                {!entries.length && (
                  <div className="search-empty">{typed ? "No players found" : "Players you open show up here"}</div>
                )}
              </CommandPrimitive.List>
            </motion.div>
          )}
        </AnimatePresence>
      </CommandPrimitive>
    </div>
  );
}
