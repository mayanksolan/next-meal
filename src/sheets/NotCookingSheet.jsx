import { logMeal, setAway } from '../logic/rules.js';
import { today, when } from '../logic/dates.js';
import { cap } from '../logic/words.js';
import { tr } from '../logic/lang.js';
import { HOW, howText, mealText } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

export default function NotCookingSheet({ date, meal, close }) {
  const s = useHousehold(),
    choose = (next, label) => {
      close();
      save(
        next,
        tr(`${label}: ${meal} ${when(date)}`, `${when(date)} ${mealText(meal)}: ${label}`),
      );
    };
  return (
    <div className="nocook">
      <h2>{tr(`${cap(meal)} ${when(date)}`, `${when(date)} ${mealText(meal)}`)}</h2>
      <p>{tr('What will you have instead?', 'इसकी जगह क्या करेंगे?')}</p>
      <div className="choices">
        {HOW.map((how) => (
          <button
            key={how}
            className="btn line"
            onClick={() => choose(setAway(s, date, meal, how), howText(how))}
          >
            {howText(how)}
          </button>
        ))}
        {meal === 'lunch' && date === today() && (
          <button
            className="btn line"
            onClick={() => choose(logMeal(s, date, [], true), tr('Leftovers', 'बचा हुआ खाना'))}
          >
            {tr('Leftovers', 'बचा हुआ खाना')}
          </button>
        )}
      </div>
      <div className="foot">
        <button className="btn" onClick={close}>
          {tr('Cancel', 'रहने दें')}
        </button>
      </div>
    </div>
  );
}
