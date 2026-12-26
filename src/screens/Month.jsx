import { useApp } from '../AppContext.jsx';
import Calendar from '../components/Calendar.jsx';
import { Holes, RoundButton } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, daysBetween, lastMade } from '../logic/rules.js';
import { monday, monthName, monthRange, nice, today } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { low, nameOf } from '../logic/words.js';
import { useHousehold } from '../state/hooks.js';

export const LAST_MONTH = 1;

function LongestWait() {
  const s = useHousehold(),
    tomorrow = addDays(today(), 1);
  const made = s.dishes
      .filter((d) => !d.hidden)
      .map((dish) => ({ dish, last: lastMade(s, dish.id, tomorrow) }))
      .filter((x) => x.last),
    [oldest] = made.sort((a, b) => (a.last < b.last ? -1 : 1));
  return (
    <aside className="hint end">
      {oldest ? (
        <>
          {tr('Longest wait:', 'सबसे ज़्यादा दिन से नहीं बना:')} <b>{low(nameOf(oldest.dish))}</b>
          {tr(`, last made on ${nice(oldest.last)}.`, `, पिछली बार ${nice(oldest.last)} को।`)}
        </>
      ) : (
        tr(
          'Nothing saved yet. Tap a day to open its week and add what you ate.',
          'अभी कुछ दर्ज नहीं है। किसी दिन को दबाकर उसका हफ़्ता खोलें और जो खाया था वह जोड़ें।',
        )
      )}
    </aside>
  );
}

export default function Month() {
  const { month, setMonth } = useApp(),
    [first, last] = monthRange(month),
    from = monday(first),
    weeks = Math.ceil((daysBetween(from, last) + 1) / 7);
  return (
    <>
      <header className="head">
        <RoundButton
          icon="back"
          className="bare white"
          label={tr('Month before', 'पिछला महीना')}
          onClick={() => setMonth(month - 1)}
        />
        <h1>
          {monthName(first)} {first.slice(0, 4)}
        </h1>
        <RoundButton
          icon="next"
          className="bare white"
          label={tr('Month after', 'अगला महीना')}
          disabled={month >= LAST_MONTH}
          onClick={() => setMonth(month + 1)}
        />
      </header>
      <main className="cal month">
        <Holes />
        <Calendar from={from} count={weeks * 7} month={monthName(first)} />
      </main>
      <LongestWait />
      <Tabs current="cooked" />
    </>
  );
}
