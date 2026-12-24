// Small pieces used on several screens.
import Icon from './Icon.jsx';
import { useApp } from '../AppContext.jsx';
import { start } from '../state/talk.js';

export const Holes = () => <div className="holes" aria-hidden="true" />;

export function RoundButton({ icon, label, className = '', ...rest }) {
  return <button className={`round ${className}`.trim()} aria-label={label} {...rest}><Icon name={icon} /></button>;
}
export const MicButton = () => <RoundButton icon="mic" className="mic" label="Talk to Next Meal" onClick={start} />;

export function FullMonthButton({ date }) {
  const { openMonth } = useApp();
  return <button className="tomonth" onClick={() => openMonth(date)}><Icon name="cal" />See the full month</button>;
}
export function NotCookingLink({ date, meal }) {
  const { openSheet } = useApp();
  return <button className="link notcook" onClick={() => openSheet({ type: 'notCooking', date, meal })}>Not cooking {meal}?</button>;
}
