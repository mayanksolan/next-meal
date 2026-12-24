import { logMeal, setAway } from '../logic/rules.js';
import { today, when } from '../logic/dates.js';
import { cap } from '../logic/words.js';
import { HOW } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

export default function NotCookingSheet({ date, meal, close }) {
  const s = useHousehold(), choose = (next, label) => { close(); save(next, `${label}: ${meal} ${when(date)}`); };
  return (
    <div className="nocook">
      <h2>{cap(meal)} {when(date)}</h2>
      <p>What will you have instead?</p>
      <div className="choices">
        {Object.entries(HOW).map(([how, label]) => <button key={how} className="btn line" onClick={() => choose(setAway(s, date, meal, how), label)}>{label}</button>)}
        {meal === 'lunch' && date === today() && <button className="btn line" onClick={() => choose(logMeal(s, date, [], true), 'Leftovers')}>Leftovers</button>}
      </div>
      <div className="foot"><button className="btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
