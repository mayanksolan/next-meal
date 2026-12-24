import { Fragment } from 'react';
import { awayOn, dishesOn, isMain, mealOf, suggest, weekday } from '../logic/rules.js';
import { DAYS, nice, today, when } from '../logic/dates.js';
import { HOW, saveDay } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

// Every tick box's value ends in the meal it belongs to: "rajma|lunch", "out|dinner".
const read = (value) => value.split('|');

const Pick = ({ name, value, checked, children }) => <label className="pick"><input type="checkbox" name={name} value={value} defaultChecked={checked} />{children}</label>;

// A meal is either cooked or not, so ticking one unticks the other.
function keepOneKind({ target: x, currentTarget: form }) {
  if (!x.checked) return;
  const [, meal] = read(x.value);
  for (const o of form.querySelectorAll('input[type=checkbox]')) if (o !== x && read(o.value)[1] === meal && (x.name === 'away' || o.name === 'away')) o.checked = false;
}

function tickedNow(s, date) {
  if (date <= today()) return new Set(dishesOn(s, date).map((d) => `${d.id}|${mealOf(s, date, d)}`));
  const { main, sabji } = suggest(s, date), planned = ['breakfast', 'dinner'].flatMap((m) => (s.extras[date]?.[m] ?? []).map((id) => `${id}|${m}`));
  return new Set([...[main, sabji].filter(Boolean).map((d) => `${d.id}|lunch`), ...planned]);
}

// What was eaten on a day, or what is planned for it.
export default function DaySheet({ date, close }) {
  const s = useHousehold(), future = date > today(), ticked = tickedNow(s, date);
  const choices = (meal, fits) => (
    <Fragment>
      {meal !== 'sweet' && Object.keys(HOW).map((how) => <Pick key={how} name="away" value={`${how}|${meal}`} checked={awayOn(s, date, meal) === how}>{how === 'out' && !future ? 'Ate out' : HOW[how]}</Pick>)}
      {s.dishes.filter((d) => (fits(d) && !d.hidden) || ticked.has(`${d.id}|${meal}`)).map((d) => <Pick key={d.id} name="dish" value={`${d.id}|${meal}`} checked={ticked.has(`${d.id}|${meal}`)}>{d.name}</Pick>)}
    </Fragment>
  );
  const group = (title, meal, fits) => <><p className="group">{title}</p>{choices(meal, fits)}</>;
  const sweets = s.dishes.some((d) => d.role === 'sweet' && (!d.hidden || ticked.has(`${d.id}|sweet`)));

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget), picks = {}, away = {};
    for (const v of form.getAll('dish')) { const [id, meal] = read(v); (picks[meal] ??= []).push(id); }
    for (const v of form.getAll('away')) { const [how, meal] = read(v); away[meal] = how; }
    close();
    save(saveDay(s, date, { picks, away, leftovers: form.has('leftovers') }), `${future ? 'Plan changed' : 'Saved'} for ${when(date)}`);
  }

  return (
    <form onSubmit={submit} onChange={keepOneKind}>
      <h2>{DAYS[weekday(date)]}, {nice(date)}</h2>
      <p>{future ? 'What do you want to plan?' : 'What did you eat?'}</p>
      {!future && <Pick name="leftovers" value="left|lunch" checked={Boolean(s.days[date]?.leftovers)}>Leftovers for lunch</Pick>}
      {group('Lunch', 'lunch', (d) => isMain(d) || d.role === 'sabji' || d.alsoLunch)}
      {group('Breakfast', 'breakfast', (d) => d.role === 'breakfast')}
      {!future && sweets && group('Sweet', 'sweet', (d) => d.role === 'sweet')}
      <details open={[...ticked].some((k) => k.endsWith('|dinner')) || Boolean(awayOn(s, date, 'dinner'))}>
        <summary className="group">Dinner</summary>
        {choices('dinner', (d) => d.role !== 'sweet')}
      </details>
      <div className="foot pair"><button className="btn line" type="button" onClick={close}>Cancel</button><button className="btn">Save</button></div>
    </form>
  );
}
