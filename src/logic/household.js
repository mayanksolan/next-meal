// What the screens and the conversation both need: reading a day, and changing one.
// Every function takes the saved household `s` and returns text or a changed copy.
import { addDays, daysBetween, forecast, breakfast, breakfasts, breakfastDay, dishesOn, mealOf, lunchDone, isCookDay, byId, logMeal, awayOn, setAway, clearAway } from './rules.js';
import { ago, today, when } from './dates.js';
import { low, names } from './words.js';

export const HOW = { out: 'Eating out', order: 'Food delivered' };
export const KIND = { dal: 'Dal', sabji: 'Sabji', full: 'Full lunch', breakfast: 'Breakfast', sweet: 'Sweet' };

// ---- Reading ----
export function awayText(s, date, meal) {
  const how = awayOn(s, date, meal);
  return how === 'out' && date < today() ? 'Ate out' : HOW[how] ?? '';
}
export function whyText(why) {
  const made = why.last ? `Last made ${ago(why.days)}` : 'Not saved in the app yet';
  return why.veg ? `${made}, ${why.veg} is at home` : made;
}
export const eatenAt = (s, date, meal) => dishesOn(s, date).filter((d) => mealOf(s, date, d) === meal);
export const breakfastDate = (s) => breakfastDay(s, today(), new Date().getHours());
// Something quick for the cook to make ahead, unless that breakfast is not eaten at home.
export const aheadFor = (s, date) => (awayOn(s, date, 'breakfast') ? null : breakfast(s, date, true));

// Suggested lunches by day, from today to `end`.
export function lunchPlan(s, end) {
  const now = today();
  return new Map(end < now ? [] : forecast(s, now, daysBetween(now, end) + 1).map((x) => [x.date, x]));
}
// Breakfast names by day: saved ones first, then suggestions from the day Today is talking about.
export function breakfastPlan(s, from, end) {
  const start = breakfastDate(s), map = new Map();
  for (let d = from; d <= end && d < start; d = addDays(d, 1)) map.set(d, [...eatenAt(s, d, 'breakfast').map((x) => x.name), awayText(s, d, 'breakfast')].filter(Boolean));
  if (end >= start) for (const x of breakfasts(s, start, daysBetween(start, end) + 1)) map.set(x.date, x.away ? [awayText(s, x.date, 'breakfast')] : x.dishes.map((q) => q.name));
  return map;
}

// One line of the Week list: a heading, a detail, and whether it is a plan or was saved.
export function describeDay(s, d, lunches, mornings) {
  const now = today(), p = lunches.get(d), done = lunchDone(s, d), ds = dishesOn(s, d), early = mornings.get(d) ?? [];
  const tag = (t, l) => (l.length ? `${t}: ${l.map(low).join(', ')}` : ''), dinnerAway = awayText(s, d, 'dinner');
  if (ds.length || done || (d <= now && s.away[d])) {
    const at = (m) => [...eatenAt(s, d, m).map((q) => q.name), awayText(s, d, m)].filter(Boolean);
    const lunch = [...at('lunch'), ...(s.days[d]?.leftovers ? ['Leftovers'] : []), ...at('sweet')];
    const detail = [lunch.slice(1).join(', '), tag('Breakfast', d > now ? early : at('breakfast')), tag('Dinner', at('dinner'))].filter(Boolean).join('. ');
    return { title: lunch[0] ?? 'No lunch saved', detail: detail || (ds[0]?.role === 'full' ? 'Full lunch' : ''), saved: d <= now };
  }
  if (p?.main) {
    const next = lunches.get(addDays(d, 1))?.main, dinner = (s.extras[d]?.dinner ?? []).map((i) => byId(s, i).name);
    return { title: p.main.name, planned: p.main, detail: [p.sabji?.name ?? 'Full lunch', next?.soak ? `Soak ${low(next.name)}` : '', tag('Breakfast', early), tag('Dinner', dinner), tag('Dinner', dinnerAway ? [dinnerAway] : [])].filter(Boolean).join('. ') };
  }
  if (!isCookDay(s, d)) return { title: 'Free day', detail: d < now ? 'Nothing saved' : ['Leftovers, or anything', tag('Breakfast', early), tag('Dinner', dinnerAway ? [dinnerAway] : [])].filter(Boolean).join('. ') };
  return { title: 'Nothing saved', detail: 'Tap to add' };
}

// "Dal, every week, winter only"
export function describeDish(d) {
  const often = d.saturday ? 'Saturdays' : d.weekend ? 'weekends' : d.every <= 7 ? 'every week' : `every ${Math.round(d.every / 7)} weeks`;
  return [KIND[d.role], often, d.winter && 'winter only', d.alsoLunch && 'sometimes lunch or dinner', d.ahead && 'can be made ahead'].filter(Boolean).join(', ');
}

// ---- Changing ----
export const without = (o, k) => { const { [k]: _, ...rest } = o; return rest; };

export function skip(s, date, ids) {
  const pins = (s.pins[date] ?? []).filter((p) => !ids.includes(p));
  return { ...s, pins: pins.length ? { ...s.pins, [date]: pins } : without(s.pins, date), skips: { ...s.skips, [date]: [...(s.skips[date] ?? []), ...ids] } };
}
export function skipBreakfast(s, date, id) {
  const next = skip(s, date, [id]);
  return { ...next, extras: { ...next.extras, [date]: without(next.extras[date] ?? {}, 'breakfast') } };
}

// Lunch plans live in `pins`; planned breakfasts and dinners in `extras`.
function plan(s, date, ids, meal = 'lunch') {
  const next = clearAway(s, date, meal);
  return meal === 'lunch' ? { ...next, pins: { ...next.pins, [date]: ids } } : { ...next, extras: { ...next.extras, [date]: { ...next.extras[date], [meal]: ids } } };
}
// Saves dishes for today or a past day, and plans them for a coming one.
export function commit(s, date, ids, meal) {
  if (date > today()) return plan(s, date, ids, meal);
  const next = logMeal(s, date, ids, false, meal ?? null);
  return meal === 'breakfast' || meal === 'dinner' ? next : { ...next, pins: without(s.pins, date) };
}
export const commitText = (s, date, ids) => `${names(ids.map((i) => byId(s, i)))} ${date > today() ? 'planned' : 'saved'} for ${when(date)}`;

// Replaces a whole day with what was ticked. `picks` and `away` map a meal to its choice.
export function saveDay(s, date, { picks = {}, away = {}, leftovers = false }) {
  const mark = (x) => Object.entries(away).reduce((a, [meal, how]) => setAway(a, date, meal, how), x), clean = { ...s, away: without(s.away, date), pins: without(s.pins, date) };
  if (date > today()) {
    const { lunch, ...rest } = picks, extra = Object.fromEntries(Object.entries(rest).filter(([, l]) => l.length));
    return mark({ ...clean, pins: lunch?.length ? { ...s.pins, [date]: lunch } : clean.pins, extras: Object.keys(extra).length ? { ...s.extras, [date]: extra } : without(s.extras, date) });
  }
  let next = { ...clean, days: without(s.days, date) };
  if (leftovers) next = logMeal(next, date, [], true);
  for (const meal of ['breakfast', 'lunch', 'sweet', 'dinner']) if (picks[meal]?.length) next = logMeal(next, date, picks[meal], leftovers && meal === 'lunch', meal);
  return mark(next);
}
