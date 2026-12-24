const SHAPES = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></>,
  swap: <path d="M5 9h13l-3-3M19 15H6l3 3" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  cal: <><rect x="4" y="6" width="16" height="14" rx="2" /><path d="M4 11h16M8 4v4M16 4v4" /></>,
  week: <path d="M4 5h16M4 12h16M4 19h16" />,
  bowl: <path d="M3 11h18a9 9 0 01-18 0zM9 4v3M15 4v3" />,
  list: <path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01" />,
  check: <path d="M5 12l5 5 9-10" />,
  plus: <path d="M12 5v14M5 12h14" />,
  gear: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.5" /><circle cx="9" cy="17" r="2.5" /></>,
};
export default function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{SHAPES[name]}</svg>;
}
