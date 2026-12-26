import { Fragment } from 'react';
import { awayOn, dishesOn, isMain, mealOf, suggest } from '../logic/rules.js';
import { dayName, nice, today, when } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { nameOf } from '../logic/words.js';
import { HOW, howText, saveDay, withBreakfast } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

// Every tick box's value ends in the meal it belongs to: "rajma|lunch", "out|dinner".
const read = (value) => value.split('|');

const Pick = ({ name, value, checked, children }) => (
  <label className="pick">
    <input type="checkbox" name={name} value={value} defaultChecked={checked} />
    {children}
  </label>
);

// A meal is either cooked or not, so ticking one unticks the other.
function keepOneKind({ target: x, currentTarget: form }) {
  if (!x.checked) return;
  const [, meal] = read(x.value);
  for (const o of form.querySelectorAll('input[type=checkbox]'))
    if (o !== x && read(o.value)[1] === meal && (x.name === 'away' || o.name === 'away'))
      o.checked = false;
}

function tickedNow(s, date) {
  if (date <= today())
    return new Set(dishesOn(s, date).map((d) => `${d.id}|${mealOf(s, date, d)}`));
  const { main, sabji } = suggest(s, date),
    planned = ['breakfast', 'dinner'].flatMap((m) =>
      (s.extras[date]?.[m] ?? []).map((id) => `${id}|${m}`),
    );
  return new Set([...[main, sabji].filter(Boolean).map((d) => `${d.id}|lunch`), ...planned]);
}

// What was eaten on a day, or what is planned for it.
export default function DaySheet({ date, close }) {
  const s = useHousehold(),
    future = date > today(),
    ticked = tickedNow(s, date);
  const choices = (meal, fits) => (
    <Fragment>
      {meal !== 'sweet' &&
        HOW.map((how) => (
          <Pick
            key={how}
            name="away"
            value={`${how}|${meal}`}
            checked={awayOn(s, date, meal) === how}
          >
            {howText(how, !future)}
          </Pick>
        ))}
      {s.dishes
        .filter((d) => (fits(d) && !d.hidden) || ticked.has(`${d.id}|${meal}`))
        .map((d) => (
          <Pick
            key={d.id}
            name="dish"
            value={`${d.id}|${meal}`}
            checked={ticked.has(`${d.id}|${meal}`)}
          >
            {nameOf(d)}
          </Pick>
        ))}
    </Fragment>
  );
  const group = (title, meal, fits) => (
    <>
      <p className="group">{title}</p>
      {choices(meal, fits)}
    </>
  );
  const sweets = s.dishes.some(
    (d) => d.role === 'sweet' && (!d.hidden || ticked.has(`${d.id}|sweet`)),
  );

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      picks = {},
      away = {};
    for (const v of form.getAll('dish')) {
      const [id, meal] = read(v);
      (picks[meal] ??= []).push(id);
    }
    for (const v of form.getAll('away')) {
      const [how, meal] = read(v);
      away[meal] = how;
    }
    const typed = form.get('new').trim(),
      [list, id] = typed ? withBreakfast(s, typed) : [s];
    if (id) {
      picks.breakfast = [...new Set([...(picks.breakfast ?? []), id])];
      delete away.breakfast;
    }
    close();
    save(
      saveDay(list, date, { picks, away, leftovers: form.has('leftovers') }),
      tr(
        `${future ? 'Plan changed' : 'Saved'} for ${when(date)}`,
        `${when(date)} के लिए ${future ? 'बदल गया' : 'दर्ज हो गया'}`,
      ),
    );
  }

  return (
    <form onSubmit={submit} onChange={keepOneKind}>
      <h2>
        {dayName(date)}, {nice(date)}
      </h2>
      <p>
        {future
          ? tr('What do you want to plan?', 'क्या बनाने का सोचा है?')
          : tr('What did you eat?', 'क्या खाया था?')}
      </p>
      {!future && (
        <Pick name="leftovers" value="left|lunch" checked={Boolean(s.days[date]?.leftovers)}>
          {tr('Leftovers for lunch', 'दोपहर में बचा हुआ खाना')}
        </Pick>
      )}
      {group(
        tr('Lunch', 'दोपहर का खाना'),
        'lunch',
        (d) => isMain(d) || d.role === 'sabji' || d.alsoLunch,
      )}
      {group(tr('Breakfast', 'नाश्ता'), 'breakfast', (d) => d.role === 'breakfast')}
      <label className="field">
        {tr('Another breakfast, not on the list', 'कोई और नाश्ता, जो सूची में नहीं है')}
        <input name="new" maxLength="40" autoComplete="off" />
      </label>
      {!future && sweets && group(tr('Sweet', 'मीठा'), 'sweet', (d) => d.role === 'sweet')}
      <details
        open={[...ticked].some((k) => k.endsWith('|dinner')) || Boolean(awayOn(s, date, 'dinner'))}
      >
        <summary className="group">{tr('Dinner', 'रात का खाना')}</summary>
        {choices('dinner', (d) => d.role !== 'sweet')}
      </details>
      <div className="foot pair">
        <button className="btn line" type="button" onClick={close}>
          {tr('Cancel', 'रहने दें')}
        </button>
        <button className="btn">{tr('Save', 'सेव करें')}</button>
      </div>
    </form>
  );
}
