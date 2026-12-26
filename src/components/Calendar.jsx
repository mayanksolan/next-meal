import { useApp } from '../AppContext.jsx';
import { addDays, awayOn, dishesOn, mealOf, weekday } from '../logic/rules.js';
import { dayNum, monthName, nice, shortDay, today } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { low, nameOf } from '../logic/words.js';
import { awayText, breakfastPlan, lunchPlan } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

// What a day's box says, breakfast aside: what was saved, else what is suggested.
function mealsOn(s, d, plan) {
  const saved = dishesOn(s, d)
    .filter((x) => mealOf(s, d, x) !== 'breakfast')
    .map(nameOf);
  const list = saved.length
    ? saved
    : plan && !plan.done
      ? [plan.main, plan.sabji].filter(Boolean).map(nameOf)
      : [];
  if (s.days[d]?.leftovers) list.push(tr('Leftovers', 'बचा हुआ'));
  if (awayOn(s, d, 'lunch')) list.unshift(awayText(s, d, 'lunch'));
  if (awayOn(s, d, 'dinner')) list.push(`${tr('Dinner', 'रात')}: ${low(awayText(s, d, 'dinner'))}`);
  return list;
}
function look(d, now, meals, month) {
  if (d === now) return 'now';
  if (d > now && meals.length) return 'plan';
  if (weekday(d) === 0) return 'sun';
  return month && monthName(d) !== month ? 'out' : '';
}

// A box for each of `count` days. Tapping one opens its week. `named` puts the weekday beside the number.
function Days({ from, count, month, named }) {
  const s = useHousehold(),
    { openWeek } = useApp(),
    now = today(),
    end = addDays(from, count - 1);
  const lunches = lunchPlan(s, end),
    mornings = breakfastPlan(s, from, end);
  return Array.from({ length: count }, (_, i) => {
    const d = addDays(from, i),
      meals = mealsOn(s, d, lunches.get(d)),
      early = mornings.get(d) ?? [];
    return (
      <button
        key={d}
        className={`cell ${look(d, now, meals, month)}`}
        onClick={() => openWeek(d)}
        aria-label={`${tr(`Week of ${nice(d)}`, `${nice(d)} का हफ़्ता`)}. ${meals.join(', ')}${early.length ? `. ${tr('Breakfast', 'नाश्ता')}: ${early.join(', ')}` : ''}`}
      >
        <b>
          {dayNum(d)}
          {named && <small>{d === now ? tr('Today', 'आज') : shortDay(weekday(d))}</small>}
        </b>
        {meals.map((m, k) => (
          <span key={k}>{low(m)}</span>
        ))}
        {early.length > 0 && <span className="early">{early.map(low).join(', ')}</span>}
      </button>
    );
  });
}
function BreakfastKey({ from, count }) {
  const s = useHousehold();
  return (
    [...breakfastPlan(s, from, addDays(from, count - 1)).values()].some((x) => x.length) && (
      <p className="key">{tr('Breakfast is below the line.', 'लाइन के नीचे नाश्ता है।')}</p>
    )
  );
}

// `count` days from a Monday. `month` greys out days of other months.
export default function Calendar({ from, count, month }) {
  return (
    <>
      <div className="grid">
        {WEEKDAYS.map((d) => (
          <span key={d} className={d === 0 ? 'sun' : ''}>
            {shortDay(d)}
          </span>
        ))}
        <Days from={from} count={count} month={month} />
      </div>
      <BreakfastKey from={from} count={count} />
    </>
  );
}
// The three days before today, today across the middle, and the three days after.
export function DaysAround() {
  const from = addDays(today(), -3);
  return (
    <>
      <div className="grid around">
        <Days from={from} count={7} named />
      </div>
      <BreakfastKey from={from} count={7} />
    </>
  );
}
