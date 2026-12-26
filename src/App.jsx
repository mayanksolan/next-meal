import { useEffect, useLayoutEffect, useMemo, useReducer, useState } from 'react';
import { AppContext } from './AppContext.jsx';
import Toast from './components/Toast.jsx';
import Dishes from './screens/Dishes.jsx';
import FamilyScreen from './screens/FamilyScreen.jsx';
import Language from './screens/Language.jsx';
import Month, { LAST_MONTH } from './screens/Month.jsx';
import Settings from './screens/Settings.jsx';
import Talk from './screens/Talk.jsx';
import Today from './screens/Today.jsx';
import Welcome from './screens/Welcome.jsx';
import Week, { LAST_WEEK } from './screens/Week.jsx';
import Sheet from './sheets/Sheet.jsx';
import { addDays, daysBetween } from './logic/rules.js';
import { monday, monthsFromNow, today } from './logic/dates.js';
import { useFamily, useHousehold, useLanguage, useRoute, useTalk } from './state/hooks.js';
import { go } from './state/route.js';
import { leave, pause } from './state/talk/index.js';

const SCREENS = {
  today: Today,
  week: Week,
  cooked: Month,
  dishes: Dishes,
  settings: Settings,
  family: FamilyScreen,
  talk: Talk,
};

function useTheme(theme) {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(
      document.documentElement,
    )
      .getPropertyValue('--main')
      .trim();
  }, [theme]);
}
// Redraws when the app comes back to the front, in case the day has changed. Stops talking when it goes away.
function useComingAndGoing() {
  const [, redraw] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    const change = () => {
      if (document.hidden) pause();
      else redraw();
    };
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
}

export default function App() {
  const { theme } = useHousehold(),
    language = useLanguage(),
    { step } = useFamily(),
    open = step === 'off' || step === 'in',
    route = useRoute(),
    talking = useTalk();
  const [week, setWeek] = useState(0),
    [month, setMonth] = useState(0),
    [filter, setFilter] = useState('all'),
    [sheet, setSheet] = useState(null);
  useTheme(theme);
  useComingAndGoing();
  useLayoutEffect(() => {
    if (route !== 'talk') leave();
    scrollTo(0, 0);
  }, [route]);

  const app = useMemo(() => {
    const goToWeek = (n) => {
      setWeek(Math.min(LAST_WEEK, n));
      go('week');
    };
    return {
      week,
      setWeek,
      month,
      setMonth,
      filter,
      setFilter,
      openSheet: setSheet,
      goToWeek,
      openWeek: (date) => goToWeek(Math.round(daysBetween(monday(today()), monday(date)) / 7)),
      // From a week that has begun, the month its last day is in, but no later than this month.
      openMonth(date) {
        const now = today(),
          end = addDays(date, 6),
          at = date > now ? date : end > now ? now : end;
        setMonth(Math.min(LAST_MONTH, monthsFromNow(at)));
        go('cooked');
      },
    };
  }, [week, month, filter]);

  const Screen = !language
    ? Language
    : !open
      ? Welcome
      : (route === 'talk' && !talking) || (route === 'family' && step !== 'in')
        ? Today
        : (SCREENS[route] ?? Today);
  return (
    <AppContext value={app}>
      <div id="app">
        <Screen />
      </div>
      <Toast />
      <Sheet sheet={open && language ? sheet : null} close={() => setSheet(null)} />
    </AppContext>
  );
}
