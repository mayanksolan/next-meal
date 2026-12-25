import { useApp } from '../AppContext.jsx';
import Breakfast from '../components/Breakfast.jsx';
import Calendar from '../components/Calendar.jsx';
import Lunch from '../components/Lunch.jsx';
import { AddRow, FullMonthButton, GearLink, Holes } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, dishesOn, focusDay, isCookDay, lunchDone, soakTonight } from '../logic/rules.js';
import { dayName, dayNum, monday, nice, today, when } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { low, nameOf, names } from '../logic/words.js';
import { awayText } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';

function Status() {
  const s = useHousehold(), { openSheet } = useApp(), now = today();
  if (lunchDone(s, now)) {
    const ate = s.days[now]?.leftovers ? tr('leftovers', 'बचा हुआ खाना') : [awayText(s, now, 'lunch') && low(awayText(s, now, 'lunch')), names(dishesOn(s, now))].filter(Boolean).join(', ');
    return <p className="note"><b>{tr('Today', 'आज')}:</b> {ate}{tr('.', '।')} <button className="link" onClick={() => openSheet({ type: 'day', date: now })}>{tr('Change', 'बदलें')}</button></p>;
  }
  return isCookDay(s, now) ? null : <p className="note">{tr('Today is a free day.', 'आज छुट्टी का दिन है।')}</p>;
}

export default function Today() {
  const s = useHousehold(), { goToWeek } = useApp(), now = today(), date = focusDay(s, now), weekdayName = dayName(date), day = when(date) === weekdayName ? nice(date) : when(date), soak = lunchDone(s, now) ? soakTonight(s, now) : null;
  return (
    <>
      <header className="brand home"><b>Next Meal</b><span lang={tr('hi-Latn', 'hi')}>{tr('Aaj kya banega?', 'आज क्या बनेगा?')}</span><GearLink /></header>
      <main className="pad">
        <Holes />
        <div className="today">
          <div className="date"><b>{dayNum(date)}</b><div><strong>{weekdayName}</strong><h1>{tr(`Lunch for ${day}`, `${day} दोपहर का खाना`)}</h1></div></div>
          <Status />
          <Lunch date={date} />
          {soak && <p className="note"><b>{tr('Tonight', 'आज रात')}:</b> {tr(`soak ${low(soak.name)}.`, `${nameOf(soak)} भिगो दें।`)}</p>}
        </div>
        <Breakfast />
        <AddRow />
      </main>
      {Object.keys(s.days).length === 0 && (
        <section className="hint">{tr('Suggestions get better once the app knows what you ate lately.', 'ऐप को पता चले कि हाल में क्या खाया, तो सुझाव बेहतर होंगे।')}<button className="btn" onClick={() => goToWeek(-1)}>{tr("Add last week's meals", 'पिछले हफ़्ते का खाना जोड़ें')}</button></section>
      )}
      <section className="cal" aria-label={tr('Last week and this week', 'पिछला और यह हफ़्ता')}>
        <Calendar from={addDays(monday(now), -7)} count={14} />
        <FullMonthButton date={now} />
      </section>
      <Tabs current="today" />
    </>
  );
}
