// Suggestion rules. Pure functions: no screen, no storage, no clock.
// They decide what is suggested, never what may be logged.
const DAY = 86400000;
const num = (iso) => Date.parse(iso + 'T00:00:00Z');
export const addDays = (iso, n) => new Date(num(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((num(b) - num(a)) / DAY);
export const weekday = (iso) => new Date(num(iso)).getUTCDay();
const month = (iso) => Number(iso.slice(5, 7));

const LUNCH = ['dal', 'full', 'sabji'];
export const isMain = (d) => d.role === 'dal' || d.role === 'full';
export const byId = (s, id) => s.dishes.find((d) => d.id === id);
export const dishesOn = (s, date) =>
  (s.days[date]?.dishes ?? []).map((id) => byId(s, id)).filter(Boolean);
const usualMeal = (d) => (LUNCH.includes(d.role) ? 'lunch' : d.role);
// A day's `at` records dishes eaten at a meal other than their usual one.
export const mealOf = (s, date, d) => s.days[date]?.at?.[d.id] ?? usualMeal(d);
// Meals not cooked at home: `away[date][meal]` is 'out' (ate out) or 'order' (food delivered).
export const awayOn = (s, date, meal) => s.away?.[date]?.[meal] ?? null;
export const lunchDone = (s, date) =>
  Boolean(s.days[date]?.leftovers || awayOn(s, date, 'lunch')) ||
  dishesOn(s, date).some((d) => mealOf(s, date, d) === 'lunch');
// Needs no sabji with it: a full lunch, or a breakfast dish someone chose for lunch.
export const standsAlone = (d) => d.role === 'full' || d.role === 'breakfast';
export const isCookDay = (s, date) => s.settings.cookDays.includes(weekday(date));

export function lastMade(s, id, before) {
  let last = null;
  for (const date in s.days)
    if (date < before && date > (last ?? '') && s.days[date].dishes?.includes(id)) last = date;
  return last;
}

const inSeason = (s, d, date) => !d.winter || s.settings.winterMonths.includes(month(date));

function vegFor(s, d) {
  return s.veg.find((v) => d.veg.includes(v.name))?.name ?? null;
}

function sinceStart(s, date) {
  const first = Object.keys(s.days).reduce((a, b) => (b < a ? b : a), date);
  return daysBetween(first, date);
}

// 1 means due today, 2 means waited twice its rhythm. A dish never logged counts as
// due when the records begin, and keeps rising so it cannot be forgotten.
function score(s, d, date) {
  let last = lastMade(s, d.id, date),
    every = d.every;
  if (d.turn)
    for (const o of s.dishes)
      if (o.turn === d.turn) {
        const l = lastMade(s, o.id, date);
        if (l && l > (last ?? '')) last = l;
        every = d.every / 2;
      }
  let v = last ? daysBetween(last, date) / every : 1 + sinceStart(s, date) / every;
  const veg = vegFor(s, d);
  if (veg) v += s.settings.fastSpoiling.includes(veg) ? 6 : 5;
  if (d.winter && month(date) === s.settings.winterMonths.at(-1)) v += 0.3;
  return v;
}

// Dishes sharing a turn: only the one made longest ago may come up.
function turnOpen(s, d, date) {
  if (!d.turn) return true;
  const mine = lastMade(s, d.id, date) ?? '';
  return !s.dishes.some(
    (o) =>
      o.id !== d.id && o.turn === d.turn && !o.hidden && (lastMade(s, o.id, date) ?? '') < mine,
  );
}

function rank(s, date, test) {
  const order = new Map(s.dishes.map((d, i) => [d.id, i]));
  return s.dishes
    .filter((d) => !d.hidden && inSeason(s, d, date) && turnOpen(s, d, date) && test(d))
    .map((d) => ({ d, v: score(s, d, date) }))
    .sort((a, b) => b.v - a.v || order.get(a.d.id) - order.get(b.d.id))
    .map((x) => x.d);
}

function choose(list, near, skip) {
  const fresh = list.filter((d) => !skip.includes(d.id));
  if (fresh.length) return fresh.find((d) => !d.like.some((l) => near.has(l))) ?? fresh[0];
  // Everything has been passed over: go round again, starting with the one passed over first.
  return [...list].sort((a, b) => skip.lastIndexOf(a.id) - skip.lastIndexOf(b.id))[0] ?? null;
}

const reason = (s, d, date) => {
  const last = lastMade(s, d.id, date);
  return { last, days: last ? daysBetween(last, date) : null, veg: vegFor(s, d) };
};

export function suggest(s, date, { quick = false } = {}) {
  const out = {
    date,
    main: null,
    sabji: null,
    why: {},
    free: !isCookDay(s, date),
    leftovers: Boolean(s.days[date]?.leftovers),
  };
  if (out.leftovers || awayOn(s, date, 'lunch')) return out;
  const skip = s.skips[date] ?? [],
    pinned = (s.pins[date] ?? []).map((id) => byId(s, id)).filter(Boolean);
  if (out.free && !pinned.length) return out;
  const near = new Set(
    [-1, 1]
      .flatMap((n) => [
        ...dishesOn(s, addDays(date, n)),
        ...(s.pins[addDays(date, n)] ?? []).map((id) => byId(s, id)).filter(Boolean),
      ])
      .flatMap((d) => d.like),
  );
  const turn = weekday(date) === s.settings.turnDay && !quick;
  const pick = (test) => {
    let list = rank(s, date, (d) => test(d) && (!quick || d.quick));
    if (!list.length) list = rank(s, date, test);
    return choose(list, near, skip);
  };
  out.main =
    pinned.find((d) => isMain(d) || d.role === 'breakfast') ??
    pick((d) => isMain(d) && Boolean(d.saturday) === turn) ??
    pick(isMain);
  if (!out.main || !standsAlone(out.main))
    out.sabji = pinned.find((d) => d.role === 'sabji') ?? pick((d) => d.role === 'sabji');
  for (const d of [out.main, out.sabji]) if (d) out.why[d.id] = reason(s, d, date);
  return out;
}

// What the coming days would look like if every suggestion were followed.
export function forecast(s, from, count) {
  let sim = { ...s, days: { ...s.days } };
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(from, i);
    if (lunchDone(sim, date))
      return {
        date,
        done: true,
        leftovers: Boolean(sim.days[date]?.leftovers),
        dishes: dishesOn(sim, date),
      };
    const x = suggest(sim, date),
      ids = [x.main, x.sabji].filter(Boolean).map((d) => d.id);
    if (ids.length) sim = logMeal(sim, date, ids, false, 'lunch');
    return x;
  });
}

export function breakfast(s, date, ahead = false) {
  const planned = byId(s, s.extras?.[date]?.breakfast?.[0]);
  if (planned) return planned;
  const weekend = [0, 6].includes(weekday(date));
  const test = (d) => d.role === 'breakfast' && (ahead ? d.ahead : Boolean(d.weekend) === weekend);
  const near = new Set(dishesOn(s, addDays(date, -1)).flatMap((d) => d.like));
  return choose(rank(s, date, test), near, s.skips[date] ?? []);
}

// Breakfasts for a run of days: what was saved, else what would be suggested in turn.
export function breakfasts(s, from, count) {
  let sim = s;
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(from, i),
      saved = dishesOn(sim, date).filter((d) => mealOf(sim, date, d) === 'breakfast');
    if (saved.length) return { date, dishes: saved };
    if (awayOn(sim, date, 'breakfast'))
      return { date, dishes: [], away: awayOn(sim, date, 'breakfast') };
    const b = breakfast(sim, date);
    if (b) sim = logMeal(sim, date, [b.id], false, 'breakfast');
    return { date, dishes: b ? [b] : [] };
  });
}

// Nobody decides tomorrow's food before the evening. Until this hour every screen stays on today.
export const EVENING = 17;
export const breakfastDay = (today, hour) => (hour >= EVENING ? addDays(today, 1) : today);

export function nextCookDay(s, date) {
  for (let i = 1; i <= 7; i++)
    if (isCookDay(s, addDays(date, i)) && !awayOn(s, addDays(date, i), 'lunch'))
      return addDays(date, i);
  return addDays(date, 1);
}
// The lunch the Today screen is about.
export const lunchDay = (s, today, hour) => (hour >= EVENING ? nextCookDay(s, today) : today);
// The next lunch that can still be decided, for someone who asks for an idea.
export const focusDay = (s, today, hour = 0) =>
  hour < EVENING && isCookDay(s, today) && !lunchDone(s, today) ? today : nextCookDay(s, today);

// `over`: lunch time has passed, so a suggestion nobody saved for today no longer counts.
export function soakTonight(s, today, over = false) {
  const next = over ? forecast(s, addDays(today, 1), 1)[0] : forecast(s, today, 2)[1];
  return next?.main?.soak ? next.main : null;
}

const drop = (o, k) => {
  const { [k]: _, ...rest } = o ?? {};
  return rest;
};
const put = (o, k, v) => (Object.keys(v).length ? { ...o, [k]: v } : drop(o, k));
export const clearAway = (s, date, meal) =>
  awayOn(s, date, meal) ? { ...s, away: put(s.away, date, drop(s.away[date], meal)) } : s;

// Marks a meal as eaten out or delivered. Its dishes are taken off, so they stay due.
export function setAway(s, date, meal, how) {
  const next = {
    ...s,
    away: { ...s.away, [date]: { ...s.away?.[date], [meal]: how } },
    extras: put(s.extras, date, drop(s.extras?.[date], meal)),
  };
  if (meal === 'lunch') next.pins = drop(s.pins, date);
  const day = s.days[date];
  if (day) {
    const kept = dishesOn(s, date)
        .filter((d) => mealOf(s, date, d) !== meal)
        .map((d) => d.id),
      at = Object.fromEntries(Object.entries(day.at ?? {}).filter(([id]) => kept.includes(id))),
      left = day.leftovers && meal !== 'lunch';
    next.days =
      kept.length || left
        ? {
            ...s.days,
            [date]: {
              dishes: kept,
              ...(Object.keys(at).length ? { at } : {}),
              ...(left ? { leftovers: true } : {}),
            },
          }
        : drop(s.days, date);
  }
  return next;
}

// Replaces dishes of the same meal on that day, keeps the rest, and uses up bought vegetables.
// `as` says which meal it was, when that is not the dish's usual one.
export function logMeal(s, date, ids, leftovers = false, as = null) {
  const added = ids.map((id) => byId(s, id)).filter(Boolean);
  const replaced = new Set(added.map((d) => as ?? usualMeal(d)));
  if (leftovers) replaced.add('lunch');
  const kept = dishesOn(s, date).filter(
    (d) => !replaced.has(mealOf(s, date, d)) && !added.includes(d),
  );
  const day = { dishes: [...kept, ...added].map((d) => d.id) };
  const at = Object.fromEntries(
    [...kept.map((d) => [d, mealOf(s, date, d)]), ...added.map((d) => [d, as ?? usualMeal(d)])]
      .filter(([d, m]) => m !== usualMeal(d))
      .map(([d, m]) => [d.id, m]),
  );
  if (Object.keys(at).length) day.at = at;
  if (leftovers || (s.days[date]?.leftovers && !replaced.has('lunch'))) day.leftovers = true;
  const veg = s.veg.filter((v) => date < v.date || !added.some((d) => d.veg.includes(v.name)));
  return {
    ...[...replaced].reduce((a, m) => clearAway(a, date, m), s),
    days: { ...s.days, [date]: day },
    veg,
  };
}
