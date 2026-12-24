import { useApp } from '../AppContext.jsx';
import Icon from '../components/Icon.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, daysBetween, isMain, lastMade } from '../logic/rules.js';
import { ago, today } from '../logic/dates.js';
import { describeDish } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';
import { micWorks, startAdding } from '../state/talk.js';

const FILTERS = { all: ['All', () => true], dal: ['Dal', isMain], sabji: ['Sabji', (d) => d.role === 'sabji'], breakfast: ['Breakfast', (d) => d.role === 'breakfast'] };
const NEVER = '9'; // sorts after every date

function DishRow({ dish, last }) {
  const { openSheet } = useApp(), n = last ? daysBetween(last, today()) : null;
  return (
    <button className="item" onClick={() => openSheet({ type: 'dish', id: dish.id })}>
      <span><b>{dish.name}</b>{describeDish(dish)}</span>
      <em className={n > dish.every ? 'late' : ''}>{!last ? 'not saved yet' : n ? ago(n) : 'today'}</em>
    </button>
  );
}

export default function Dishes() {
  const s = useHousehold(), { filter, setFilter, openSheet } = useApp(), tomorrow = addDays(today(), 1), shown = s.dishes.filter((d) => !d.hidden);
  const list = shown.filter(FILTERS[filter][1]).map((dish) => ({ dish, last: lastMade(s, dish.id, tomorrow) })).sort((a, b) => (a.last ?? NEVER).localeCompare(b.last ?? NEVER));
  // Asked aloud when the phone can listen, typed when it cannot.
  const add = () => (micWorks() ? startAdding() : openSheet({ type: 'dish' }));
  return (
    <>
      <header className="top">
        <div><h1>Our dishes</h1><a className="round bare white" href="#settings" aria-label="Settings"><Icon name="gear" /></a><button className="add" onClick={add}><Icon name="plus" />Add dish</button></div>
        <div className="chips">
          {Object.entries(FILTERS).map(([k, [label]]) => <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{k === 'all' ? `${label} ${shown.length}` : label}</button>)}
        </div>
      </header>
      <main className="sheet plain">{list.map((x) => <DishRow key={x.dish.id} {...x} />)}</main>
      <Tabs current="dishes" />
    </>
  );
}
