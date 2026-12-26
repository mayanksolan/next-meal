// What the screens and the conversation both need: reading a day, and changing one.
// Every function takes the saved household `s` and returns text or a changed copy.
import {
  addDays,
  daysBetween,
  forecast,
  breakfast,
  breakfasts,
  breakfastDay,
  dishesOn,
  EVENING,
  focusDay,
  lunchDay,
  soakTonight,
  mealOf,
  lunchDone,
  isCookDay,
  byId,
  logMeal,
  awayOn,
  setAway,
  clearAway,
} from './rules.js';
import { ago, clock, today, when } from './dates.js';
import { tr } from './lang.js';
import { sameName, withDish } from './adddish.js';
import { isHindi, romanName } from './hindi.js';
import { cap, low, nameOf, names, vegOf } from './words.js';

export const HOW = ['out', 'order'];
export const howText = (how, past) =>
  ({
    out: past ? tr('Ate out', 'बाहर खाया') : tr('Eating out', 'बाहर खाएंगे'),
    order: tr('Food delivered', past ? 'खाना मंगवाया' : 'खाना मंगवाएंगे'),
  })[how] ?? '';
export const kinds = () => ({
  dal: tr('Dal', 'दाल'),
  sabji: tr('Sabji', 'सब्ज़ी'),
  full: tr('Full lunch', 'पूरा खाना'),
  breakfast: tr('Breakfast', 'नाश्ता'),
  sweet: tr('Sweet', 'मीठा'),
});
// A meal's name. Hindi has another form before words like "के लिए": pass `before`.
export const mealText = (meal, before) =>
  tr(
    meal,
    {
      breakfast: before ? 'नाश्ते' : 'नाश्ता',
      lunch: before ? 'दोपहर के खाने' : 'दोपहर का खाना',
      dinner: before ? 'रात के खाने' : 'रात का खाना',
      sweet: 'मीठा',
    }[meal],
  );
export const lastText = (days) => tr(`Last made ${ago(days)}`, `पिछली बार ${ago(days)}`);
export const neverText = () => tr('Not saved in the app yet', 'ऐप में अभी दर्ज नहीं');

// ---- Reading ----
export function awayText(s, date, meal) {
  return howText(awayOn(s, date, meal), date < today());
}
export function whyText(why) {
  const made = why.last ? lastText(why.days) : neverText();
  return why.veg ? `${made}, ${tr(`${why.veg} is at home`, `${vegOf(why.veg)} घर में है`)}` : made;
}
export const eatenAt = (s, date, meal) =>
  dishesOn(s, date).filter((d) => mealOf(s, date, d) === meal);
export const evening = () => clock.hour() >= EVENING;
export const breakfastDate = () => breakfastDay(today(), clock.hour());
export const lunchDate = (s) => lunchDay(s, today(), clock.hour());
export const ideaDate = (s) => focusDay(s, today(), clock.hour());
export const soakNext = (s) => soakTonight(s, today(), evening());
// The lunch saved for a day: its dishes, leftovers, or how it was eaten out.
export const lunchText = (s, d) =>
  [
    awayText(s, d, 'lunch'),
    s.days[d]?.leftovers && tr('Leftovers', 'बचा हुआ खाना'),
    names(eatenAt(s, d, 'lunch')),
  ]
    .filter(Boolean)
    .join(', ');
// Something quick for the cook to make ahead, unless that breakfast is not eaten at home.
export const aheadFor = (s, date) =>
  awayOn(s, date, 'breakfast') ? null : breakfast(s, date, true);

// Suggested lunches by day, from today to `end`. In the evening, today's is no longer a suggestion.
export function lunchPlan(s, end) {
  const now = evening() ? addDays(today(), 1) : today();
  return new Map(
    end < now ? [] : forecast(s, now, daysBetween(now, end) + 1).map((x) => [x.date, x]),
  );
}
// Breakfast names by day: saved ones first, then suggestions from the day Today is talking about.
export function breakfastPlan(s, from, end) {
  const start = breakfastDate(),
    map = new Map();
  for (let d = from; d <= end && d < start; d = addDays(d, 1))
    map.set(
      d,
      [...eatenAt(s, d, 'breakfast').map(nameOf), awayText(s, d, 'breakfast')].filter(Boolean),
    );
  if (end >= start)
    for (const x of breakfasts(s, start, daysBetween(start, end) + 1))
      map.set(x.date, x.away ? [awayText(s, x.date, 'breakfast')] : x.dishes.map(nameOf));
  return map;
}

// One line of the Week list: a heading, a detail, and whether it is a plan or was saved.
export function describeDay(s, d, lunches, mornings) {
  const now = today(),
    p = lunches.get(d),
    done = lunchDone(s, d),
    ds = dishesOn(s, d),
    early = mornings.get(d) ?? [];
  const tag = (t, l) => (l.length ? `${t}: ${l.map(low).join(', ')}` : ''),
    dinnerAway = awayText(s, d, 'dinner');
  const BREAKFAST = tr('Breakfast', 'नाश्ता'),
    DINNER = tr('Dinner', 'रात'),
    FULL = tr('Full lunch', 'पूरा खाना'),
    line = (parts) => parts.filter(Boolean).join(tr('. ', '। '));
  if (ds.length || done || (d <= now && s.away[d])) {
    const at = (m) => [...eatenAt(s, d, m).map(nameOf), awayText(s, d, m)].filter(Boolean);
    const lunch = [
      ...at('lunch'),
      ...(s.days[d]?.leftovers ? [tr('Leftovers', 'बचा हुआ खाना')] : []),
      ...at('sweet'),
    ];
    const detail = line([
      lunch.slice(1).join(', '),
      tag(BREAKFAST, d > now ? early : at('breakfast')),
      tag(DINNER, at('dinner')),
    ]);
    return {
      title: lunch[0] ?? tr('No lunch saved', 'दोपहर का खाना दर्ज नहीं'),
      detail: detail || (ds[0]?.role === 'full' ? FULL : ''),
      saved: d <= now,
    };
  }
  if (p?.main) {
    const next = lunches.get(addDays(d, 1))?.main,
      dinner = (s.extras[d]?.dinner ?? []).map((i) => nameOf(byId(s, i)));
    return {
      title: nameOf(p.main),
      planned: p.main,
      detail: line([
        p.sabji ? nameOf(p.sabji) : FULL,
        next?.soak ? tr(`Soak ${low(next.name)}`, `${nameOf(next)} भिगोना है`) : '',
        tag(BREAKFAST, early),
        tag(DINNER, dinner),
        tag(DINNER, dinnerAway ? [dinnerAway] : []),
      ]),
    };
  }
  if (!isCookDay(s, d))
    return {
      title: tr('Free day', 'छुट्टी का दिन'),
      detail:
        d < now
          ? tr('Nothing saved', 'कुछ दर्ज नहीं')
          : line([
              tr('Leftovers, or anything', 'बचा हुआ, या कुछ भी'),
              tag(BREAKFAST, early),
              tag(DINNER, dinnerAway ? [dinnerAway] : []),
            ]),
    };
  return { title: tr('Nothing saved', 'कुछ दर्ज नहीं'), detail: tr('Tap to add', 'जोड़ने के लिए दबाएं') };
}

// "Dal, every week, winter only"
export function describeDish(d) {
  const often = d.saturday
    ? tr('Saturdays', 'शनिवार को')
    : d.weekend
      ? tr('weekends', 'शनिवार-रविवार')
      : d.every <= 7
        ? tr('every week', 'हर हफ़्ते')
        : tr(`every ${Math.round(d.every / 7)} weeks`, `हर ${Math.round(d.every / 7)} हफ़्ते में`);
  return [
    kinds()[d.role],
    often,
    d.winter && tr('winter only', 'सिर्फ़ सर्दियों में'),
    d.alsoLunch && tr('sometimes lunch or dinner', 'कभी दोपहर या रात में भी'),
    d.ahead && tr('can be made ahead', 'पहले से बन सकता है'),
  ]
    .filter(Boolean)
    .join(', ');
}

// ---- Changing ----
export const without = (o, k) => {
  const { [k]: _, ...rest } = o;
  return rest;
};

export function skip(s, date, ids) {
  const pins = (s.pins[date] ?? []).filter((p) => !ids.includes(p));
  return {
    ...s,
    pins: pins.length ? { ...s.pins, [date]: pins } : without(s.pins, date),
    skips: { ...s.skips, [date]: [...(s.skips[date] ?? []), ...ids] },
  };
}
export function skipBreakfast(s, date, id) {
  const next = skip(s, date, [id]);
  return {
    ...next,
    extras: { ...next.extras, [date]: without(next.extras[date] ?? {}, 'breakfast') },
  };
}

// Lunch plans live in `pins`; planned breakfasts and dinners in `extras`.
function plan(s, date, ids, meal = 'lunch') {
  const next = clearAway(s, date, meal);
  return meal === 'lunch'
    ? { ...next, pins: { ...next.pins, [date]: ids } }
    : { ...next, extras: { ...next.extras, [date]: { ...next.extras[date], [meal]: ids } } };
}
// Saves dishes for today or a past day, and plans them for a coming one.
export function commit(s, date, ids, meal) {
  if (date > today()) return plan(s, date, ids, meal);
  const next = logMeal(s, date, ids, false, meal ?? null);
  return meal === 'breakfast' || meal === 'dinner'
    ? next
    : { ...next, pins: without(s.pins, date) };
}
export const commitText = (s, date, ids) => {
  const what = names(ids.map((i) => byId(s, i))),
    later = date > today();
  return tr(
    `${what} ${later ? 'planned' : 'saved'} for ${when(date)}`,
    `${when(date)} के लिए ${what} ${later ? 'तय' : 'दर्ज'}`,
  );
};

// The list with a breakfast that was typed or said, and its id.
export function withBreakfast(s, typed) {
  const name = isHindi(typed) ? cap(romanName(typed)) : cap(typed),
    same = s.dishes.find((d) => nameOf(d) === typed) ?? sameName(name, s.dishes);
  if (same && !same.hidden) return [s, same.id];
  return withDish(s, { name, role: 'breakfast', every: 14, ...(isHindi(typed) && { hi: typed }) });
}
// Replaces a whole day with what was ticked. `picks` and `away` map a meal to its choice.
export function saveDay(s, date, { picks = {}, away = {}, leftovers = false }) {
  const mark = (x) =>
      Object.entries(away).reduce((a, [meal, how]) => setAway(a, date, meal, how), x),
    clean = { ...s, away: without(s.away, date), pins: without(s.pins, date) };
  if (date > today()) {
    const { lunch, ...rest } = picks,
      extra = Object.fromEntries(Object.entries(rest).filter(([, l]) => l.length));
    return mark({
      ...clean,
      pins: lunch?.length ? { ...s.pins, [date]: lunch } : clean.pins,
      extras: Object.keys(extra).length ? { ...s.extras, [date]: extra } : without(s.extras, date),
    });
  }
  let next = { ...clean, days: without(s.days, date) };
  if (leftovers) next = logMeal(next, date, [], true);
  for (const meal of ['breakfast', 'lunch', 'sweet', 'dinner'])
    if (picks[meal]?.length)
      next = logMeal(next, date, picks[meal], leftovers && meal === 'lunch', meal);
  return mark(next);
}
