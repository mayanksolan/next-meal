import { useApp } from '../AppContext.jsx';
import { breakfast, clearAway, daysBetween, lastMade } from '../logic/rules.js';
import { ago, today, when } from '../logic/dates.js';
import { names } from '../logic/words.js';
import { awayText, breakfastDate, commit, eatenAt, skipBreakfast } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';
import { NotCookingLink, RoundButton } from './Small.jsx';

const Row = ({ date, name, note, children }) => (
  <section className="bf" aria-label="Breakfast">
    <div><h3>Breakfast {when(date)}</h3><b>{name}</b><p>{note}</p></div>
    {children}
  </section>
);

// One breakfast: today's in the morning, tomorrow's after that.
export default function Breakfast() {
  const s = useHousehold(), { openSheet } = useApp(), date = breakfastDate(s), away = awayText(s, date, 'breakfast');
  if (away) {
    return <Row date={date} name={away} note="Nothing to cook"><button className="link" onClick={() => save(clearAway(s, date, 'breakfast'))}>Cook instead</button></Row>;
  }
  const saved = eatenAt(s, date, 'breakfast');
  if (saved.length) {
    return <Row date={date} name={names(saved)} note="Saved"><button className="link" onClick={() => openSheet({ type: 'day', date })}>Change</button></Row>;
  }
  const dish = breakfast(s, date);
  if (!dish) return null;
  const planned = s.extras[date]?.breakfast?.length, last = lastMade(s, dish.id, date), day = when(date);
  const choose = () => save(commit(s, date, [dish.id], 'breakfast'), `${dish.name} ${date > today() ? 'planned' : 'saved'} for breakfast ${day}`);
  return (
    <Row date={date} name={dish.name} note={planned ? 'Planned' : last ? `Last made ${ago(daysBetween(last, date))}` : 'Not saved in the app yet'}>
      {!planned && <RoundButton icon="check" className="fill" label={`Choose ${dish.name} for breakfast ${day}`} onClick={choose} />}
      <RoundButton icon="swap" label={`Change breakfast, ${dish.name}`} onClick={() => save(skipBreakfast(s, date, dish.id))} />
      <NotCookingLink date={date} meal="breakfast" />
    </Row>
  );
}
