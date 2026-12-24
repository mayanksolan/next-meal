import { DISHES, SETTINGS } from './dishes.js';
const KEY = 'next-meal';
const fresh = () => ({ version: 5, dishes: structuredClone(DISHES), settings: SETTINGS, days: {}, pins: {}, extras: {}, away: {}, skips: {}, veg: [], theme: 'turmeric' });
let state, past = [];

// Brings meals saved by an older version up to date.
export function migrate(s) {
  const v = s.version ?? 1, change = (f) => { s = { ...s, dishes: s.dishes.map(f) }; };
  // Lauki chana dal used to count as a full lunch; it now comes with a sabji.
  if (v < 2) change((d) => (d.id === 'lauki-chana' && d.role === 'full' ? { ...d, role: 'dal' } : d));
  // Saag used to be a sabji; with makke ki roti it is a full lunch.
  if (v < 3) change((d) => (d.id === 'saag' && d.role === 'sabji' ? { ...DISHES.find((x) => x.id === 'saag'), every: d.every, hidden: d.hidden } : d));
  // Parathas joined the family's list.
  if (v < 4) s = { ...s, dishes: [...s.dishes, ...DISHES.filter((d) => d.like.includes('paratha') && !s.dishes.some((x) => x.id === d.id || x.name.toLowerCase() === d.name.toLowerCase()))] };
  // Parathas are usually breakfast, sometimes lunch or dinner.
  if (v < 5) change((d) => (d.role === 'full' && DISHES.some((x) => x.id === d.id && x.alsoLunch) ? { ...d, role: 'breakfast', alsoLunch: true } : d));
  return { ...s, version: Math.max(v, 5) };
}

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
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function undo() { if (!past.length) return false; const p = past.pop(); set({ ...p, theme: state.theme }, { undoable: false }); return true; }
