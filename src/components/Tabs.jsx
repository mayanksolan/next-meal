import Icon from './Icon.jsx';
import { tr } from '../logic/lang.js';

const tabs = () => [
  ['today', tr('Today', 'आज'), 'bowl'],
  ['week', tr('Week', 'हफ़्ता'), 'week'],
  ['cooked', tr('Month', 'महीना'), 'cal'],
  ['dishes', tr('Dishes', 'डिश'), 'list'],
];

export default function Tabs({ current }) {
  return (
    <nav aria-label={tr('Main', 'मुख्य')}>
      {tabs().map(([to, label, icon]) => (
        <a key={to} href={`#${to}`} aria-current={to === current ? 'page' : undefined}>
          <span>
            <Icon name={icon} />
          </span>
          {label}
        </a>
      ))}
    </nav>
  );
}
