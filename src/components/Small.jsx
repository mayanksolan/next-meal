// Small pieces used on several screens.
import Icon from './Icon.jsx';
import { useApp } from '../AppContext.jsx';
import { tr } from '../logic/lang.js';
import { mealText } from '../logic/household.js';
import { cameFrom } from '../state/route.js';
import { useFamily } from '../state/hooks.js';
import { start } from '../state/talk/index.js';

export const Holes = () => <div className="holes" aria-hidden="true" />;

export function RoundButton({ icon, label, className = '', ...rest }) {
  return (
    <button className={`round ${className}`.trim()} aria-label={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
export const MicButton = () => (
  <RoundButton
    icon="mic"
    className="mic"
    label={tr('Talk to Next Meal', 'Next Meal से बात करें')}
    onClick={start}
  />
);

export function FullMonthButton({ date }) {
  const { openMonth } = useApp();
  return (
    <button className="tomonth" onClick={() => openMonth(date)}>
      <Icon name="cal" />
      {tr('See the full month', 'पूरा महीना देखें')}
    </button>
  );
}
export const GearLink = () => (
  <a className="round bare white" href="#settings" aria-label={tr('Settings', 'सेटिंग')}>
    <Icon name="gear" />
  </a>
);
export const BackLink = () => (
  <a className="round bare white" href={`#${cameFrom()}`} aria-label={tr('Back', 'वापस')}>
    <Icon name="back" />
  </a>
);

// What people look for but would not guess: adding a dish, and adding someone from the family.
export function AddRow() {
  const { openSheet } = useApp(),
    { step } = useFamily();
  return (
    <div className="addrow">
      <button className="add" onClick={() => openSheet({ type: 'dish' })}>
        <Icon name="plus" />
        {tr('Add a new dish', 'नई डिश जोड़ें')}
      </button>
      {step === 'in' && (
        <a className="tomonth" href="#family">
          <Icon name="family" />
          {tr('Add family', 'परिवार जोड़ें')}
        </a>
      )}
    </div>
  );
}
export function NotCookingLink({ date, meal }) {
  const { openSheet } = useApp();
  return (
    <button className="link notcook" onClick={() => openSheet({ type: 'notCooking', date, meal })}>
      {tr(`Not cooking ${meal}?`, `${mealText(meal)} नहीं बनाना?`)}
    </button>
  );
}
