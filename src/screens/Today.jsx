import { useApp } from '../AppContext.jsx';
import Breakfast from '../components/Breakfast.jsx';
import Calendar from '../components/Calendar.jsx';
import Lunch from '../components/Lunch.jsx';
import { FullMonthButton, Holes } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, dishesOn, focusDay, isCookDay, lunchDone, soakTonight, weekday } from '../logic/rules.js';
import { DAYS, dayNum, monday, nice, today, when } from '../logic/dates.js';
import { low, names } from '../logic/words.js';
import { awayText } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';

function Status() {
  const s = useHousehold(), { openSheet } = useApp(), now = today();
  if (lunchDone(s, now)) {
    const ate = s.days[now]?.leftovers ? 'leftovers' : [awayText(s, now, 'lunch') && low(awayText(s, now, 'lunch')), names(dishesOn(s, now))].filter(Boolean).join(', ');
    return <p className="note"><b>Today:</b> {ate}. <button className="link" onClick={() => openSheet({ type: 'day', date: now })}>Change</button></p>;
  }
  return isCookDay(s, now) ? null : <p className="note">Today is a free day.</p>;
}

export default function Today() {
  const s = useHousehold(), { goToWeek } = useApp(), now = today(), date = focusDay(s, now), weekdayName = DAYS[weekday(date)], soak = lunchDone(s, now) ? soakTonight(s, now) : null;
  return (
    <>
      <header className="brand"><b>Next Meal</b><span lang="hi-Latn">Aaj kya banega?</span></header>
      <main className="pad">
        <Holes />
        <div className="today">
          <div className="date"><b>{dayNum(date)}</b><div><strong>{weekdayName}</strong><h1>Lunch for {when(date) === weekdayName ? nice(date) : when(date)}</h1></div></div>
          <Status />
          <Lunch date={date} />
          {soak && <p className="note"><b>Tonight:</b> soak {low(soak.name)}.</p>}
        </div>
        <Breakfast />
      </main>
      {Object.keys(s.days).length === 0 && (
        <section className="hint">Suggestions get better once the app knows what you ate lately.<button className="btn" onClick={() => goToWeek(-1)}>Add last week's meals</button></section>
      )}
      <section className="cal" aria-label="Last week and this week">
        <Calendar from={addDays(monday(now), -7)} count={14} />
        <FullMonthButton date={now} />
      </section>
      <Tabs current="today" />
    </>
  );
}
