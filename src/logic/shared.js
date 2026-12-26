// How a household is stored for a family. It is cut into a few records, `dishes`, `home` and one
// for each month, and a change touches only the dish or day it is about. So two people can save
// different things at the same time. `theme` is left out: it belongs to the phone.
import { DISHES } from './dishes.js';

const BY_DAY = ['days', 'pins', 'extras', 'away', 'skips'];
const place = new Map(DISHES.map((d, i) => [d.id, i]));
const inOrder = (a, b) =>
  (place.get(a.id) ?? 999) - (place.get(b.id) ?? 999) || (a.id < b.id ? -1 : 1);

// The same text for the same content, whatever order its keys are in.
const text = (v) =>
  JSON.stringify(v, (_, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  );

function pieces(s) {
  const all = new Map(),
    add = (value, ...path) => all.set(JSON.stringify(path), value);
  for (const d of s.dishes) add(d, 'dishes', 'items', d.id);
  for (const part of BY_DAY)
    for (const [date, v] of Object.entries(s[part])) add(v, date.slice(0, 7), part, date);
  for (const v of s.veg) add(v.date, 'home', 'veg', v.name);
  add(s.settings, 'home', 'settings');
  add(s.version, 'home', 'version');
  return all;
}

// What turns household `a` into `b`: a list of { path, value }, with no value for something removed.
export function changes(a, b) {
  const was = pieces(a),
    is = pieces(b),
    list = [];
  for (const [k, v] of is)
    if (text(v) !== text(was.get(k)))
      list.push({ path: JSON.parse(k), value: JSON.parse(JSON.stringify(v)) });
  for (const k of was.keys()) if (!is.has(k)) list.push({ path: JSON.parse(k) });
  return list;
}

// Records with the changes made. The records passed in are left alone.
export function apply(records, list) {
  const next = structuredClone(records);
  for (const { path, value } of list) {
    let at = next;
    for (const k of path.slice(0, -1)) at = at[k] ??= {};
    if (value === undefined) delete at[path.at(-1)];
    else at[path.at(-1)] = value;
  }
  return next;
}
export const toRecords = (s) =>
  apply(
    {},
    [...pieces(s)].map(([k, v]) => ({ path: JSON.parse(k), value: JSON.parse(JSON.stringify(v)) })),
  );

export function fromRecords(records) {
  const { dishes, home, ...months } = records,
    s = Object.fromEntries(BY_DAY.map((part) => [part, {}]));
  for (const m of Object.values(months)) for (const part of BY_DAY) Object.assign(s[part], m[part]);
  return {
    ...s,
    version: home.version,
    settings: home.settings,
    dishes: Object.values(dishes.items).sort(inOrder),
    veg: Object.entries(home.veg ?? {})
      .map(([name, date]) => ({ name, date }))
      .sort((a, b) => (a.date + a.name < b.date + b.name ? -1 : 1)),
  };
}
