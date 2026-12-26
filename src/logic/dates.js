// Dates as the family says them. Days are 'YYYY-MM-DD' in the phone's own time zone.
import { tr } from './lang.js';
import { addDays, daysBetween, weekday } from './rules.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  DAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
export const dayName = (d) => tr(DAYS, DAYS_HI)[weekday(d)];
export const shortDay = (n) => tr(DAYS[n].slice(0, 3), DAYS_HI[n].replace('वार', ''));
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTHS_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

export const today = () => {
  const n = new Date();
  return [n.getFullYear(), n.getMonth() + 1, n.getDate()]
    .map((x) => String(x).padStart(2, '0'))
    .join('-');
};
// The hour, in one place so the tests can choose it.
export const clock = { hour: () => new Date().getHours() };
export const dayNum = (d) => Number(d.slice(8));
export const monthName = (d) => tr(MONTHS, MONTHS_HI)[Number(d.slice(5, 7)) - 1];
export const nice = (d) => `${dayNum(d)} ${monthName(d)}`;
export const monday = (d) => addDays(d, -((weekday(d) + 6) % 7));
export const ago = (n) => (n === 1 ? tr('yesterday', 'कल') : tr(`${n} days ago`, `${n} दिन पहले`));

export function when(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return tr('today', 'आज');
  if (n === 1) return tr('tomorrow', 'कल');
  if (n === -1) return tr('yesterday', 'बीते कल');
  return n > 1 && n < 7 ? dayName(d) : nice(d);
}

// How many months `date` is from this month.
export function monthsFromNow(date) {
  const now = today();
  return (
    (Number(date.slice(0, 4)) - Number(now.slice(0, 4))) * 12 +
    Number(date.slice(5, 7)) -
    Number(now.slice(5, 7))
  );
}
// The first and last day of the month `offset` months from now.
export function monthRange(offset) {
  const now = today(),
    y = Number(now.slice(0, 4)),
    m = Number(now.slice(5, 7)) - 1 + offset,
    iso = (d) => new Date(d).toISOString().slice(0, 10);
  return [iso(Date.UTC(y, m, 1)), iso(Date.UTC(y, m + 1, 0))];
}
