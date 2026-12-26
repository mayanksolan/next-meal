import { useApp } from '../AppContext.jsx';
import Icon from '../components/Icon.jsx';
import Lunch from '../components/Lunch.jsx';
import { FullMonthButton, RoundButton } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { addDays, isCookDay, lunchDone, weekday } from '../logic/rules.js';
import { dayNum, monday, nice, shortDay, today } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { low, nameOf } from '../logic/words.js';
import { breakfastPlan, describeDay, evening, lunchPlan, skip } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

export const LAST_WEEK = 8;

function weekTitle(n) {
  const near = {
    '-1': tr('Last week', 'पिछला हफ़्ता'),
    0: tr('This week', 'यह हफ़्ता'),
    1: tr('Next week', 'अगला हफ़्ता'),
  }[n];
  return (
    near ?? (n < 0 ? tr(`${-n} weeks ago`, `${-n} हफ़्ते पहले`) : tr(`In ${n} weeks`, `${n} हफ़्ते बाद`))
  );
}

// Today, while lunch is still open.
function TodayCard({ date, early }) {
  return (
    <section className="now-card">
      <div>
        <strong>{dayNum(date)}</strong>
        <span>{tr('Lunch today', 'आज दोपहर का खाना')}</span>
      </div>
      <Lunch date={date} />
      {early.length > 0 && (
        <p className="note">
          {tr('Breakfast', 'नाश्ता')}: {early.map(low).join(', ')}
        </p>
      )}
    </section>
  );
}

function Day({ date, lunches, mornings }) {
  const s = useHousehold(),
    { openSheet } = useApp(),
    { title, detail, planned, saved } = describeDay(s, date, lunches, mornings);
  return (
    <div className={`day ${planned ? 'plan' : ''}`}>
      <button onClick={() => openSheet({ type: 'day', date })}>
        <span className={`num ${weekday(date) === 0 ? 'sun' : ''}`}>
          <b>{dayNum(date)}</b>
          {shortDay(weekday(date))}
        </span>
        <span className="what">
          <b>{title}</b>
          {detail}
        </span>
      </button>
      {planned && (
        <RoundButton
          icon="swap"
          label={tr(`Change ${planned.name}`, `${nameOf(planned)} बदलें`)}
          onClick={() => save(skip(s, date, [planned.id]))}
        />
      )}
      {saved && (
        <span className="done">
          <Icon name="check" />
        </span>
      )}
    </div>
  );
}

export default function Week() {
  const s = useHousehold(),
    { week, setWeek } = useApp(),
    now = today(),
    from = addDays(monday(now), week * 7),
    end = addDays(from, 6);
  const lunches = lunchPlan(s, end),
    mornings = breakfastPlan(s, from, end);
  return (
    <>
      <header className="head">
        <RoundButton
          icon="back"
          className="white"
          label={tr('Week before', 'पिछला हफ़्ता')}
          onClick={() => setWeek(week - 1)}
        />
        <div>
          <h1>{weekTitle(week)}</h1>
          <p>{tr(`${nice(from)} to ${nice(end)}`, `${nice(from)} से ${nice(end)}`)}</p>
        </div>
        <RoundButton
          icon="next"
          className="white"
          label={tr('Week after', 'अगला हफ़्ता')}
          disabled={week >= LAST_WEEK}
          onClick={() => setWeek(week + 1)}
        />
      </header>
      <FullMonthButton date={from} />
      <main className="sheet">
        {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) =>
          d === now && !evening() && !lunchDone(s, d) && isCookDay(s, d) ? (
            <TodayCard key={d} date={d} early={mornings.get(d) ?? []} />
          ) : (
            <Day key={d} date={d} lunches={lunches} mornings={mornings} />
          ),
        )}
      </main>
      <Tabs current="week" />
    </>
  );
}
