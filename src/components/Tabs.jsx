import Icon from './Icon.jsx';

const TABS = [['today', 'Today', 'bowl'], ['week', 'Week', 'week'], ['cooked', 'Month', 'cal'], ['dishes', 'Dishes', 'list']];

export default function Tabs({ current }) {
  return (
    <nav aria-label="Main">
      {TABS.map(([to, label, icon]) => (
        <a key={to} href={`#${to}`} aria-current={to === current ? 'page' : undefined}><span><Icon name={icon} /></span>{label}</a>
      ))}
    </nav>
  );
}
