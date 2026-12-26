// The household's dishes and meals. On its own, the phone keeps them. In a family, the family's
// shared records do, and `send` passes each change on to them.
import { DISHES, SETTINGS } from '../logic/dishes.js';
import { migrate } from '../logic/migrate.js';
import { loadLanguage } from './language.js';
import { apply, changes, fromRecords } from '../logic/shared.js';
const KEY = 'next-meal';
const fresh = () => ({
  version: 5,
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: {},
  pins: {},
  extras: {},
  away: {},
  skips: {},
  veg: [],
  theme: 'turmeric',
});
let state = fresh(),
  past = [],
  family = null;
const watchers = new Set();
export const subscribe = (f) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
const show = (next) => {
  state = next;
  for (const f of watchers) f();
};

// Meals that cannot be read are kept, in case they can be rescued later.
function setAside(raw) {
  try {
    localStorage.setItem(KEY + '-unreadable', raw);
  } catch {
    /* no room for a second copy */
  }
}

export function load() {
  loadLanguage();
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    state = raw ? { ...fresh(), ...migrate(JSON.parse(raw)) } : fresh();
  } catch {
    state = fresh();
    if (raw) setAside(raw);
  }
  navigator.storage?.persist?.();
  return state;
}
export const get = () => state;

const keep = (s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
};
// The colour stays with the phone, next to any meals it had before joining a family.
function keepTheme(theme) {
  let own;
  try {
    own = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* written again below */
  }
  return keep({ ...fresh(), ...own, theme });
}
function pass(list) {
  family.records = apply(family.records, list);
  show({ ...fromRecords(family.records), theme: state.theme });
  if (list.length) family.send(list);
}
export function set(next, { undoable = true } = {}) {
  // In a family, undo takes back only this change, not what others saved since.
  if (undoable) past = [...past.slice(-19), family ? changes(next, state) : state];
  if (!family) {
    show(next);
    return keep(next);
  }
  const list = changes(state, next),
    saved = next.theme === state.theme || keepTheme(next.theme);
  state = { ...state, theme: next.theme };
  pass(list);
  return saved;
}
export function undo() {
  if (!past.length) return false;
  const p = past.pop();
  if (family) pass(p);
  else set({ ...p, theme: state.theme }, { undoable: false });
  return true;
}

// Shows a family's records, first when it opens and then whenever anyone changes them.
export function receive(records, send) {
  if (!family) past = [];
  family = { records, send };
  const shared = fromRecords(records),
    current = migrate(shared),
    list = changes(shared, current);
  if (list.length) {
    family.records = apply(records, list);
    send(list);
  }
  show({ ...current, theme: state.theme });
}
export function leaveFamily() {
  if (family) {
    family = null;
    past = [];
    show(load());
  }
}
