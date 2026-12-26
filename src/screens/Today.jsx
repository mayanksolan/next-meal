import { useApp } from '../AppContext.jsx';
import Breakfast from '../components/Breakfast.jsx';
import { DaysAround } from '../components/Calendar.jsx';
import Lunch from '../components/Lunch.jsx';
import { AddRow, FullMonthButton, GearLink, Holes, MicButton } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { isCookDay, lunchDone } from '../logic/rules.js';
import { dayName, dayNum, nice, today, when } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { low, nameOf } from '../logic/words.js';
import { evening, lunchDate, lunchText, soakNext } from '../logic/household.js';
import { useHousehold } from '../state/hooks.js';

// Before the evening: what is saved for today, or that nothing is planned.
function TodayLunch({ date }) {
  const s = useHousehold(),
    { openSheet } = useApp(),
    done = lunchDone(s, date),
    open = () => openSheet({ type: 'day', date });
  if (!done && (isCookDay(s, date) || s.pins[date]?.length)) return <Lunch date={date} />;
  return (
    <>
      <div className="dish">
        <div>
          <h2>{done ? lunchText(s, date) : tr('Free day', 'छुट्टी का दिन')}</h2>
          <p>{done ? tr('Saved', 'दर्ज है') : tr('Leftovers, or anything', 'बचा हुआ, या कुछ भी')}</p>
        </div>
      </div>
      <div className="pair">
        <button className="btn line" onClick={open}>
          {done ? tr('Change', 'बदलें') : tr('Add what you ate', 'जो खाया वह जोड़ें')}
        </button>
        <MicButton />
      </div>
    </>
  );
}
// In the evening the page is about the next lunch. This line keeps today's in reach.
function TodayWas() {
  const s = useHousehold(),
    { openSheet } = useApp(),
    now = today(),
    done = lunchDone(s, now);
  return (
    <p className="note">
      <b>{tr('Today', 'आज')}:</b>{' '}
      {done ? low(lunchText(s, now)) : tr('lunch is not saved', 'दोपहर का खाना दर्ज नहीं है')}
      {tr('.', '।')}{' '}
      <button className="link" onClick={() => openSheet({ type: 'day', date: now })}>
        {done ? tr('Change', 'बदलें') : tr('Add it', 'जोड़ें')}
      </button>
    </p>
  );
}

export default function Today() {
  const s = useHousehold(),
    { goToWeek } = useApp(),
    now = today(),
    date = lunchDate(s),
    weekdayName = dayName(date),
    day = when(date) === weekdayName ? nice(date) : when(date),
    soak = evening() || lunchDone(s, now) ? soakNext(s) : null;
  return (
    <>
      <header className="brand home">
        <b>Next Meal</b>
        <span lang={tr('hi-Latn', 'hi')}>{tr('Aaj kya banega?', 'आज क्या बनेगा?')}</span>
        <GearLink />
      </header>
      <main className="pad">
        <Holes />
        <div className="today">
          <div className="date">
            <b>{dayNum(date)}</b>
            <div>
              <strong>{weekdayName}</strong>
              <h1>{tr(`Lunch for ${day}`, `${day} दोपहर का खाना`)}</h1>
            </div>
          </div>
          {date === now ? (
            <TodayLunch date={now} />
          ) : (
            <>
              <TodayWas />
              <Lunch date={date} />
            </>
          )}
          {soak && (
            <p className="note">
              <b>{tr('Tonight', 'आज रात')}:</b>{' '}
              {tr(`soak ${low(soak.name)}.`, `${nameOf(soak)} भिगो दें।`)}
            </p>
          )}
        </div>
        <Breakfast />
        <AddRow />
      </main>
      {Object.keys(s.days).length === 0 && (
        <section className="hint">
          {tr(
            'Suggestions get better once the app knows what you ate lately.',
            'ऐप को पता चले कि हाल में क्या खाया, तो सुझाव बेहतर होंगे।',
          )}
          <button className="btn" onClick={() => goToWeek(-1)}>
            {tr("Add last week's meals", 'पिछले हफ़्ते का खाना जोड़ें')}
          </button>
        </section>
      )}
      <section
        className="cal"
        aria-label={tr('Three days before and after today', 'आज से तीन दिन पहले और बाद')}
      >
        <DaysAround />
        <FullMonthButton date={now} />
      </section>
      <Tabs current="today" />
    </>
  );
}
