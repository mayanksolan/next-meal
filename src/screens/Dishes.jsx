import { useApp } from '../AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { GearLink } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, daysBetween, isMain, lastMade } from '../logic/rules.js';
import { ago, today } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { nameOf } from '../logic/words.js';
import { describeDish } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';

const FILTERS = {
  all: () => true,
  dal: isMain,
  sabji: (d) => d.role === 'sabji',
  breakfast: (d) => d.role === 'breakfast',
};
const labels = () => ({
  all: tr('All', 'सभी'),
  dal: tr('Dal', 'दाल'),
  sabji: tr('Sabji', 'सब्ज़ी'),
  breakfast: tr('Breakfast', 'नाश्ता'),
});
const NEVER = '9'; // sorts after every date

function DishRow({ dish, last }) {
  const { openSheet } = useApp(),
    n = last ? daysBetween(last, today()) : null;
  return (
    <button className="item" onClick={() => openSheet({ type: 'dish', id: dish.id })}>
      <span>
        <b>{nameOf(dish)}</b>
        {describeDish(dish)}
      </span>
      <em className={n > dish.every ? 'late' : ''}>
        {!last ? tr('not saved yet', 'दर्ज नहीं') : n ? ago(n) : tr('today', 'आज')}
      </em>
    </button>
  );
}

export default function Dishes() {
  const s = useHousehold(),
    { filter, setFilter, openSheet } = useApp(),
    tomorrow = addDays(today(), 1),
    shown = s.dishes.filter((d) => !d.hidden);
  const list = shown
    .filter(FILTERS[filter])
    .map((dish) => ({ dish, last: lastMade(s, dish.id, tomorrow) }))
    .sort((a, b) => (a.last ?? NEVER).localeCompare(b.last ?? NEVER));
  return (
    <>
      <header className="top">
        <div>
          <h1>{tr('Our dishes', 'हमारी डिश')}</h1>
          <GearLink />
          <button className="add" onClick={() => openSheet({ type: 'dish' })}>
            <Icon name="plus" />
            {tr('Add dish', 'डिश जोड़ें')}
          </button>
        </div>
        <div className="chips">
          {Object.entries(labels()).map(([k, label]) => (
            <button
              key={k}
              className="chip"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {k === 'all' ? `${label} ${shown.length}` : label}
            </button>
          ))}
        </div>
      </header>
      <main className="sheet plain">
        {list.map((x) => (
          <DishRow key={x.dish.id} {...x} />
        ))}
      </main>
      <Tabs current="dishes" />
    </>
  );
}
