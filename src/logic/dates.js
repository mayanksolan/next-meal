// Dates as the family says them. Days are 'YYYY-MM-DD' in the phone's own time zone.
import { addDays, daysBetween, weekday } from './rules.js';

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const today = () => {
  const n = new Date();
  return [n.getFullYear(), n.getMonth() + 1, n.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
};
export const dayNum = (d) => Number(d.slice(8));
export const monthName = (d) => MONTHS[Number(d.slice(5, 7)) - 1];
export const nice = (d) => `${dayNum(d)} ${monthName(d)}`;
export const monday = (d) => addDays(d, -((weekday(d) + 6) % 7));
export const ago = (n) => (n === 1 ? 'yesterday' : `${n} days ago`);

export function when(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 1 && n < 7 ? DAYS[weekday(d)] : nice(d);
}

// How many months `date` is from this month.
export function monthsFromNow(date) {
  const now = today();
  return (Number(date.slice(0, 4)) - Number(now.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(now.slice(5, 7));
}
// The first and last day of the month `offset` months from now.
export function monthRange(offset) {
  const now = today(), y = Number(now.slice(0, 4)), m = Number(now.slice(5, 7)) - 1 + offset, iso = (d) => new Date(d).toISOString().slice(0, 10);
  return [iso(Date.UTC(y, m, 1)), iso(Date.UTC(y, m + 1, 0))];
}
