import { useApp } from '../AppContext.jsx';
import { breakfast, clearAway, daysBetween, lastMade } from '../logic/rules.js';
import { today, when } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { nameOf, names } from '../logic/words.js';
import {
  awayText,
  breakfastDate,
  commit,
  eatenAt,
  lastText,
  neverText,
  skipBreakfast,
} from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';
import Icon from './Icon.jsx';
import { NotCookingLink, RoundButton } from './Small.jsx';

const Row = ({ date, name, note, children }) => (
  <section className="bf" aria-label={tr('Breakfast', 'नाश्ता')}>
    <div>
      <h3>{tr(`Breakfast ${when(date)}`, `${when(date)} का नाश्ता`)}</h3>
      <b>{name}</b>
      <p>{note}</p>
    </div>
    {children}
  </section>
);

// One breakfast: today's until the evening, then tomorrow's.
export default function Breakfast() {
  const s = useHousehold(),
    { openSheet } = useApp(),
    date = breakfastDate(),
    away = awayText(s, date, 'breakfast');
  if (away) {
    return (
      <Row date={date} name={away} note={tr('Nothing to cook', 'कुछ नहीं बनाना है')}>
        <button className="link" onClick={() => save(clearAway(s, date, 'breakfast'))}>
          {tr('Cook instead', 'घर पर बनाएंगे')}
        </button>
      </Row>
    );
  }
  const saved = eatenAt(s, date, 'breakfast');
  if (saved.length) {
    return (
      <Row date={date} name={names(saved)} note={tr('Saved', 'दर्ज है')}>
        <button className="link" onClick={() => openSheet({ type: 'breakfast', date })}>
          {tr('Change', 'बदलें')}
        </button>
      </Row>
    );
  }
  const dish = breakfast(s, date);
  if (!dish) return null;
  const planned = s.extras[date]?.breakfast?.length,
    last = lastMade(s, dish.id, date),
    day = when(date),
    name = nameOf(dish);
  const choose = () =>
    save(
      commit(s, date, [dish.id], 'breakfast'),
      tr(
        `${name} ${date > today() ? 'planned' : 'saved'} for breakfast ${day}`,
        `${day} के नाश्ते के लिए ${name} ${date > today() ? 'तय' : 'दर्ज'}`,
      ),
    );
  return (
    <Row
      date={date}
      name={name}
      note={
        planned ? tr('Planned', 'तय है') : last ? lastText(daysBetween(last, date)) : neverText()
      }
    >
      {!planned && (
        <RoundButton
          icon="check"
          className="fill"
          label={tr(`Choose ${name} for breakfast ${day}`, `${day} के नाश्ते के लिए ${name} चुनें`)}
          onClick={choose}
        />
      )}
      <RoundButton
        icon="swap"
        label={tr(`Change breakfast, ${name}`, `नाश्ता बदलें, ${name}`)}
        onClick={() => save(skipBreakfast(s, date, dish.id))}
      />
      <button className="other" onClick={() => openSheet({ type: 'breakfast', date })}>
        <Icon name="mic" />
        {tr('Say or type another', 'कुछ और बोलें या लिखें')}
      </button>
      <NotCookingLink date={date} meal="breakfast" />
    </Row>
  );
}
