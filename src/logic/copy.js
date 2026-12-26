// A copy of the dishes and meals as a file, and reading one back. A copy may have been changed or
// damaged since it was made, and in a family everyone gets what is in it, so all of it is checked.
import { SETTINGS } from './dishes.js';
import { migrate } from './migrate.js';

const PARTS = ['version', 'dishes', 'settings', 'days', 'pins', 'extras', 'away', 'skips', 'veg'];
const ROLES = ['dal', 'sabji', 'full', 'breakfast', 'sweet'];
const MEALS = ['breakfast', 'lunch', 'sweet', 'dinner'];

export const makeCopy = (s, date) =>
  JSON.stringify(
    {
      app: 'next-meal',
      date,
      household: Object.fromEntries(PARTS.map((k) => [k, s[k]])),
    },
    null,
    1,
  );

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const isName = (x) => typeof x === 'string' && x.length > 0 && x.length <= 80;
// Ids and vegetables become field names in the family's records, which cannot look like __this__.
const isId = (x) => isName(x) && !x.startsWith('__');
const isDate = (x) =>
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  !Number.isNaN(Date.parse(x)) &&
  new Date(x).toISOString().startsWith(x);
const optional = (ok) => (x) => x === undefined || ok(x);
const listOf = (ok) => (x) => Array.isArray(x) && x.every(ok);
const mapOf = (key, ok) => (x) =>
  isObject(x) && Object.entries(x).every(([k, v]) => key(k) && ok(v));
const isMeal = (x) => MEALS.includes(x);

const isDish = (d) =>
  isObject(d) &&
  isId(d.id) &&
  isName(d.name) &&
  optional(isName)(d.hi) &&
  ROLES.includes(d.role) &&
  Number.isFinite(d.every) &&
  d.every > 0 &&
  [d.veg, d.like, d.aka].every(listOf(isName));
const isDay = (d) =>
  isObject(d) && optional(listOf(isId))(d.dishes) && optional(mapOf(isId, isMeal))(d.at);
const isSettings = (x) =>
  isObject(x) &&
  [x.cookDays, x.winterMonths].every(listOf(Number.isInteger)) &&
  x.winterMonths.length > 0 &&
  Number.isInteger(x.turnDay) &&
  listOf(isName)(x.fastSpoiling);

const isHousehold = (s) =>
  isObject(s) &&
  optional(Number.isInteger)(s.version) &&
  Array.isArray(s.dishes) &&
  s.dishes.length > 0 &&
  s.dishes.every(isDish) &&
  new Set(s.dishes.map((d) => d.id)).size === s.dishes.length &&
  isSettings(s.settings) &&
  mapOf(isDate, isDay)(s.days) &&
  [s.pins, s.skips].every(mapOf(isDate, listOf(isId))) &&
  mapOf(isDate, mapOf(isMeal, listOf(isId)))(s.extras) &&
  mapOf(
    isDate,
    mapOf(isMeal, (how) => how === 'out' || how === 'order'),
  )(s.away) &&
  listOf((v) => isObject(v) && isId(v.name) && isDate(v.date))(s.veg);

// Gives { date, household }, or null when the file is not a whole copy from this app.
export function readCopy(text) {
  let copy;
  try {
    copy = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(copy) || copy.app !== 'next-meal' || !isDate(copy.date)) return null;
  const s = isObject(copy.household) && { settings: SETTINGS, ...copy.household };
  if (!isHousehold(s)) return null;
  // A plan for a dish that is no longer on the list cannot be shown.
  const has = new Set(s.dishes.map((d) => d.id)),
    known = (ids) => ids.filter((id) => has.has(id)),
    each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  const household = migrate({
    ...Object.fromEntries(PARTS.map((k) => [k, s[k]])),
    pins: each(s.pins, known),
    extras: each(s.extras, (meals) => each(meals, known)),
  });
  return { date: copy.date, household };
}
