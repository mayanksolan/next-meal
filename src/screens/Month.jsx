import { useApp } from '../AppContext.jsx';
import Calendar from '../components/Calendar.jsx';
import { Holes, RoundButton } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, daysBetween, lastMade } from '../logic/rules.js';
import { monday, monthName, monthRange, nice, today } from '../logic/dates.js';
import { low } from '../logic/words.js';
import { useHousehold } from '../state/hooks.js';

export const LAST_MONTH = 1;

function LongestWait() {
  const s = useHousehold(), tomorrow = addDays(today(), 1);
  const made = s.dishes.filter((d) => !d.hidden).map((dish) => ({ dish, last: lastMade(s, dish.id, tomorrow) })).filter((x) => x.last), [oldest] = made.sort((a, b) => (a.last < b.last ? -1 : 1));
  return <p className="hint end">{oldest ? <>Longest wait: <b>{low(oldest.dish.name)}</b>, last made on {nice(oldest.last)}.</> : 'Nothing saved yet. Tap a day to open its week and add what you ate.'}</p>;
}

export default function Month() {
  const { month, setMonth } = useApp(), [first, last] = monthRange(month), from = monday(first), weeks = Math.ceil((daysBetween(from, last) + 1) / 7);
  return (
    <>
      <header className="head">
        <RoundButton icon="back" className="bare white" label="Month before" onClick={() => setMonth(month - 1)} />
        <h1>{monthName(first)} {first.slice(0, 4)}</h1>
        <RoundButton icon="next" className="bare white" label="Month after" disabled={month >= LAST_MONTH} onClick={() => setMonth(month + 1)} />
      </header>
      <main className="cal month"><Holes /><Calendar from={from} count={weeks * 7} month={monthName(first)} /></main>
      <LongestWait />
      <Tabs current="cooked" />
    </>
  );
}
