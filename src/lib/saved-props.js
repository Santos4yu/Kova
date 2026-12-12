import { useSyncExternalStore } from "react";

const KEY = "kova_saved_props_v1";
const listeners = new Set();
function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value.filter((row) => row && typeof row.key === "string" && typeof row.id === "string" && typeof row.name === "string" && typeof row.stat === "string" && Number.isFinite(row.line)).slice(0, 50) : [];
  } catch { return []; }
}
let saved = read();
const emit = () => listeners.forEach((listener) => listener());
export const savedKey = (p, stat) => `${p.id}:${stat}:${p.startsAt || "research"}`;
export function toggleSaved(p, stat, line, standardLine = null, score = null) {
  if (!p?.id || !Number.isFinite(line)) return false;
  const key = savedKey(p, stat);
  if (!saved.some((row) => row.key === key) && saved.length >= 50) return false;
  const next = saved.some((row) => row.key === key)
    ? saved.filter((row) => row.key !== key)
    : [{ key, id: String(p.id), name: p.name, team: p.team, stat, line, standardLine: Number.isFinite(standardLine) ? standardLine : null, startsAt: p.startsAt || null, opp: p.opp || null, score: Number.isFinite(score) ? score : null, savedAt: new Date().toISOString() }, ...saved];
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { return false; }
  saved = next;
  emit();
  return true;
}
export function removeSaved(key) {
  try {
    const next = saved.filter((row) => row.key !== key);
    localStorage.setItem(KEY, JSON.stringify(next));
    saved = next;
    emit();
    return true;
  } catch { return false; }
}
window.addEventListener("storage", (event) => { if (event.key === KEY || event.key === null) { saved = read(); emit(); } });
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
export const useSaved = () => useSyncExternalStore(subscribe, () => saved);
