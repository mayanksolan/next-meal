const SHAPES = {
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0014 0M12 18v3" />
    </>
  ),
  swap: <path d="M5 9h13l-3-3M19 15H6l3 3" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  cal: (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M4 11h16M8 4v4M16 4v4" />
    </>
  ),
  week: <path d="M4 5h16M4 12h16M4 19h16" />,
  bowl: <path d="M3 11h18a9 9 0 01-18 0zM9 4v3M15 4v3" />,
  list: <path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01" />,
  check: <path d="M5 12l5 5 9-10" />,
  plus: <path d="M12 5v14M5 12h14" />,
  gear: (
    <>
      <path d="M10.4 5.4L10.5 2.5L13.5 2.5L13.6 5.4L15.5 6.2L17.6 4.2L19.8 6.4L17.8 8.5L18.6 10.4L21.5 10.5L21.5 13.5L18.6 13.6L17.8 15.5L19.8 17.6L17.6 19.8L15.5 17.8L13.6 18.6L13.5 21.5L10.5 21.5L10.4 18.6L8.5 17.8L6.4 19.8L4.2 17.6L6.2 15.5L5.4 13.6L2.5 13.5L2.5 10.5L5.4 10.4L6.2 8.5L4.2 6.4L6.4 4.2L8.5 6.2z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  family: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0113 0M19 8v6M16 11h6" />
    </>
  ),
};
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {SHAPES[name]}
    </svg>
  );
}
