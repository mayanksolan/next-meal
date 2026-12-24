// The household's dishes and meals, kept in this browser.
import { DISHES, SETTINGS } from '../logic/dishes.js';
import { migrate } from '../logic/migrate.js';
const KEY = 'next-meal';
const fresh = () => ({ version: 5, dishes: structuredClone(DISHES), settings: SETTINGS, days: {}, pins: {}, extras: {}, away: {}, skips: {}, veg: [], theme: 'turmeric' });
let state = fresh(), past = [];
const watchers = new Set();
export const subscribe = (f) => { watchers.add(f); return () => watchers.delete(f); };

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); state = raw ? { ...fresh(), ...migrate(JSON.parse(raw)) } : fresh(); }
  catch { if (raw) localStorage.setItem(KEY + '-unreadable', raw); state = fresh(); }
  navigator.storage?.persist?.();
  return state;
}
export const get = () => state;
export function set(next, { undoable = true } = {}) {
  if (undoable) past = [...past.slice(-19), state];
  state = next; for (const f of watchers) f();
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function undo() { if (!past.length) return false; const p = past.pop(); set({ ...p, theme: state.theme }, { undoable: false }); return true; }
