import * as store from './store.js';
import { suggest, forecast, breakfast, focusDay, addDays, daysBetween, weekday, lastMade, logMeal, soakTonight, dishesOn, lunchDone, isCookDay, isMain, byId, mealOf, standsAlone, breakfastDay, breakfasts, awayOn, setAway, clearAway } from './rules.js';
import { understand, readMeal } from './understand.js';
import { readName, readKind, readOften, readYesNo, traits, sameName } from './adddish.js';
import { speak, listen, hush, canListen } from './voice.js';

const $ = (q) => document.querySelector(q);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const P = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', swap: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  cal: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 11h16M8 4v4M16 4v4"/>', week: '<path d="M4 5h16M4 12h16M4 19h16"/>', bowl: '<path d="M3 11h18a9 9 0 01-18 0zM9 4v3M15 4v3"/>', list: '<path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01"/>',
  check: '<path d="M5 12l5 5 9-10"/>', plus: '<path d="M12 5v14M5 12h14"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>',
};
const ic = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const today = () => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
const dayNum = (d) => Number(d.slice(8)), monthName = (d) => MONTHS[Number(d.slice(5, 7)) - 1], nice = (d) => `${dayNum(d)} ${monthName(d)}`;
const monday = (d) => addDays(d, -((weekday(d) + 6) % 7));
const when = (d) => { const n = daysBetween(today(), d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 1 && n < 7 ? DAYS[weekday(d)] : nice(d); };
const cap = (t) => t[0].toUpperCase() + t.slice(1), join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
const low = (t) => t[0].toLowerCase() + t.slice(1), names = (ds) => join(ds.map((d, i) => (i ? low(d.name) : d.name)));
const ago = (n) => (n === 1 ? 'yesterday' : `${n} days ago`);
const S = store.get;
const ui = { week: 0, month: 0, filter: 'all', talk: null };

function save(next, message) {
  const ok = store.set(next); render();
  if (!ok) toast('This phone could not save that. Its storage may be full.'); else if (message) toast(message, true);
}
let toastTimer;
function toast(text, undoable) {
  const t = $('#toast'); t.innerHTML = `<p>${esc(text)}</p>${undoable ? '<button class="link" data-do="undo">Undo</button>' : ''}`; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 6000);
}
const whyText = (w) => { const a = w.last ? `Last made ${ago(w.days)}` : 'Not saved in the app yet'; return w.veg ? `${a}, ${w.veg} is at home` : a; };
const holes = '<div class="holes" aria-hidden="true"></div>';
const micBtn = '<button class="round mic" data-do="talk" aria-label="Talk to Next Meal">' + ic('mic') + '</button>';
const tabs = (cur) => `<nav aria-label="Main">${[['today', 'Today', 'bowl'], ['week', 'Week', 'week'], ['cooked', 'Month', 'cal'], ['dishes', 'Dishes', 'list']].map(([h, n, i]) => `<a href="#${h}"${h === cur ? ' aria-current="page"' : ''}><span>${ic(i)}</span>${n}</a>`).join('')}</nav>`;
const dishRow = (d, w, date) => `<div class="dish"><div><h2>${esc(d.name)}</h2><p>${esc(whyText(w))}</p></div><button class="round" data-do="skip" data-id="${d.id}" data-date="${date}" aria-label="Change ${esc(d.name)}">${ic('swap')}</button></div>`;

function lunchBlock(date) {
  const x = suggest(S(), date), ds = [x.main, x.sabji].filter(Boolean), isToday = date === today();
  if (!ds.length) return `<p class="note">No dishes to suggest. Add some on the Dishes screen.</p>`;
  const soak = isToday && x.main?.soak ? `<p class="note">${esc(x.main.name)} needs soaking the night before.</p>` : '';
  return ds.map((d) => dishRow(d, x.why[d.id], date)).join('') + soak + `<div class="pair"><button class="btn" data-do="accept" data-date="${date}">${isToday ? "We're making this" : `Plan this for ${when(date)}`}</button>${micBtn}</div>${notCooking(date, 'lunch')}`;
}
const HOW = { out: 'Eating out', order: 'Food delivered' };
const awayText = (date, meal) => { const how = awayOn(S(), date, meal); return how === 'out' && date < today() ? 'Ate out' : HOW[how] ?? ''; };
const notCooking = (date, meal) => `<button class="link" data-do="notcook" data-date="${date}" data-meal="${meal}">Not cooking ${meal}?</button>`;
// Something quick for the cook to make ahead, unless that breakfast is not eaten at home.
const aheadFor = (date) => (awayOn(S(), date, 'breakfast') ? null : breakfast(S(), date, true));
const bfDay = () => breakfastDay(S(), today(), new Date().getHours());
// Breakfast names by day: saved ones before today, suggestions from the day Today is talking about.
function bfNames(from, end) {
  const saved = (d) => dishesOn(S(), d).filter((x) => mealOf(S(), d, x) === 'breakfast'), start = bfDay(), map = new Map();
  for (let d = from; d <= end && d < start; d = addDays(d, 1)) map.set(d, [...saved(d).map((x) => x.name), awayText(d, 'breakfast')].filter(Boolean));
  if (end >= start) for (const x of breakfasts(S(), start, daysBetween(start, end) + 1)) map.set(x.date, x.away ? [awayText(x.date, 'breakfast')] : x.dishes.map((q) => q.name));
  return map;
}
function breakfastBlock() {
  const date = bfDay(), gone = awayText(date, 'breakfast');
  if (gone) return `<section class="bf" aria-label="Breakfast"><div><h3>Breakfast ${when(date)}</h3><b>${gone}</b><p>Nothing to cook</p></div><button class="link" data-do="cookit" data-date="${date}" data-meal="breakfast">Cook instead</button></section>`;
  const saved = dishesOn(S(), date).filter((d) => mealOf(S(), date, d) === 'breakfast'), planned = S().extras[date]?.breakfast?.length, b = saved[0] ?? breakfast(S(), date);
  if (!b) return '';
  const last = lastMade(S(), b.id, date), done = saved.length || planned, name = esc(b.name);
  const note = saved.length ? 'Saved' : planned ? 'Planned' : last ? `Last made ${ago(daysBetween(last, date))}` : 'Not saved in the app yet';
  return `<section class="bf" aria-label="Breakfast"><div><h3>Breakfast ${when(date)}</h3><b>${saved.length ? esc(names(saved)) : name}</b><p>${note}</p></div>${done ? '' : `<button class="round fill" data-do="bfyes" data-id="${b.id}" data-date="${date}" aria-label="Choose ${name} for breakfast ${when(date)}">${ic('check')}</button>`}${saved.length ? `<button class="link" data-do="edit" data-date="${date}">Change</button>` : `<button class="round" data-do="bfskip" data-id="${b.id}" data-date="${date}" aria-label="Change breakfast, ${name}">${ic('swap')}</button>`}${saved.length ? '' : notCooking(date, 'breakfast')}</section>`;
}
function cells(from, n, month) {
  const now = today(), end = addDays(from, n - 1), plan = end >= now ? new Map(forecast(S(), now, daysBetween(now, end) + 1).map((x) => [x.date, x])) : new Map(), early = bfNames(from, end);
  return `<div class="grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<span class="${i === 6 ? 'sun' : ''}">${d}</span>`).join('')}${Array.from({ length: n }, (_, i) => {
    const d = addDays(from, i), logged = dishesOn(S(), d).filter((x) => mealOf(S(), d, x) !== 'breakfast'), p = plan.get(d);
    const names = logged.length ? logged.map((x) => x.name) : p && !p.done ? [p.main, p.sabji].filter(Boolean).map((x) => x.name) : [];
    if (S().days[d]?.leftovers) names.push('Leftovers');
    if (awayOn(S(), d, 'lunch')) names.unshift(awayText(d, 'lunch'));
    if (awayOn(S(), d, 'dinner')) names.push(`Dinner: ${low(awayText(d, 'dinner'))}`);
    const bf = early.get(d) ?? [];
    const c = d === now ? 'now' : d > now && names.length ? 'plan' : weekday(d) === 0 ? 'sun' : month && monthName(d) !== month ? 'out' : '';
    return `<button class="cell ${c}" data-do="openweek" data-date="${d}" aria-label="Week of ${nice(d)}. ${esc(names.join(', '))}${bf.length ? `. Breakfast: ${esc(bf.join(', '))}` : ''}"><b>${dayNum(d)}</b>${names.map((x) => `<span>${esc(low(x))}</span>`).join('')}${bf.length ? `<span class="early">${bf.map((x) => esc(low(x))).join(', ')}</span>` : ''}</button>`;
  }).join('')}</div>${[...early.values()].some((x) => x.length) ? '<p class="key">Breakfast is below the line.</p>' : ''}`;
}

const screens = {
  today() {
    const now = today(), f = focusDay(S(), now), done = lunchDone(S(), now), ds = dishesOn(S(), now), soak = soakTonight(S(), now);
    const status = done ? `<p class="note"><b>Today:</b> ${esc(S().days[now]?.leftovers ? 'leftovers' : [low(awayText(now, 'lunch')), names(ds)].filter(Boolean).join(', '))}. <button class="link" data-do="edit" data-date="${now}">Change</button></p>` : !isCookDay(S(), now) ? '<p class="note">Today is a free day.</p>' : '';
    return `<header class="brand"><b>Next Meal</b><span lang="hi-Latn">Aaj kya banega?</span></header>
    <main class="pad">${holes}<div class="today"><div class="date"><b>${dayNum(f)}</b><div><strong>${DAYS[weekday(f)]}</strong><h1>Lunch for ${when(f) === DAYS[weekday(f)] ? nice(f) : when(f)}</h1></div></div>${status}${lunchBlock(f)}${soak && done ? `<p class="note"><b>Tonight:</b> soak ${esc(low(soak.name))}.</p>` : ''}</div>${breakfastBlock()}</main>
    ${Object.keys(S().days).length ? '' : `<section class="hint">Suggestions get better once the app knows what you ate lately.<button class="btn" data-do="lastweek">Add last week's meals</button></section>`}
    <section class="cal" aria-label="Last week and this week">${cells(addDays(monday(now), -7), 14)}<button class="tomonth" data-do="openmonth" data-date="${now}">${ic('cal')}See the full month</button></section>${tabs('today')}`;
  },
  week() {
    const now = today(), from = addDays(monday(now), ui.week * 7), end = addDays(from, 6), plan = end >= now ? new Map(forecast(S(), now, daysBetween(now, end) + 1).map((x) => [x.date, x])) : new Map(), early = bfNames(from, end);
    const title = { '-1': 'Last week', 0: 'This week', 1: 'Next week' }[ui.week] ?? (ui.week < 0 ? `${-ui.week} weeks ago` : `In ${ui.week} weeks`);
    const row = (d) => {
      const p = plan.get(d), done = lunchDone(S(), d), ds = dishesOn(S(), d), sun = weekday(d) === 0, bf = (early.get(d) ?? []).map(low).join(', ');
      if (d === now && !done && isCookDay(S(), d)) return `<section class="now-card"><div><strong>${dayNum(d)}</strong><span>Lunch today</span></div>${lunchBlock(d)}${bf ? `<p class="note">Breakfast: ${esc(bf)}</p>` : ''}</section>`;
      let a, b = '', planned = false;
      if (ds.length || done || (d <= now && S().away[d])) {
        const at = (m) => [...ds.filter((q) => mealOf(S(), d, q) === m).map((q) => q.name), awayText(d, m)].filter(Boolean), left = S().days[d]?.leftovers, parts = [...at('lunch'), ...(left ? ['Leftovers'] : []), ...at('sweet')], tag = (t, l) => (l.length ? `${t}: ${l.map(low).join(', ')}` : '');
        a = parts.shift() ?? 'No lunch saved'; b = [parts.join(', '), tag('Breakfast', d > now ? (early.get(d) ?? []) : at('breakfast')), tag('Dinner', at('dinner'))].filter(Boolean).join('. ') || (ds[0]?.role === 'full' ? 'Full lunch' : '');
      }
      else if (p?.main) { planned = true; a = p.main.name; b = p.sabji?.name ?? 'Full lunch'; const nx = plan.get(addDays(d, 1)); if (nx?.main?.soak) b += `. Soak ${low(nx.main.name)}`; if (bf) b += `. Breakfast: ${bf}`; const eve = S().extras[d]?.dinner; if (eve?.length) b += `. Dinner: ${eve.map((i) => low(byId(S(), i).name)).join(', ')}`; if (awayOn(S(), d, 'dinner')) b += `. Dinner: ${low(awayText(d, 'dinner'))}`; }
      else if (!isCookDay(S(), d)) { a = 'Free day'; b = d < now ? 'Nothing saved' : `Leftovers, or anything${bf ? `. Breakfast: ${bf}` : ''}${awayOn(S(), d, 'dinner') ? `. Dinner: ${low(awayText(d, 'dinner'))}` : ''}`; }
      else { a = 'Nothing saved'; b = 'Tap to add'; }
      return `<div class="day ${planned ? 'plan' : ''}"><button data-do="edit" data-date="${d}"><span class="num ${sun ? 'sun' : ''}"><b>${dayNum(d)}</b>${DAYS[weekday(d)].slice(0, 3)}</span><span class="what"><b>${esc(a)}</b>${esc(b)}</span></button>${planned ? `<button class="round" data-do="skip" data-id="${p.main.id}" data-date="${d}" aria-label="Change ${esc(p.main.name)}">${ic('swap')}</button>` : d <= now && (ds.length || done || S().away[d]) ? `<span style="color:var(--main)">${ic('check')}</span>` : ''}</div>`;
    };
    return `<header class="head"><button class="round white" data-do="week" data-n="-1" aria-label="Week before">${ic('back')}</button><div><h1>${title}</h1><p>${nice(from)} to ${nice(end)}</p></div><button class="round white" data-do="week" data-n="1" aria-label="Week after"${ui.week >= 8 ? ' disabled style="opacity:.4"' : ''}>${ic('next')}</button></header><button class="tomonth" data-do="openmonth" data-date="${from}">${ic('cal')}See the full month</button><main class="sheet">${Array.from({ length: 7 }, (_, i) => row(addDays(from, i))).join('')}</main>${tabs('week')}`;
  },
  cooked() {
    const now = today(), y = Number(now.slice(0, 4)), m = Number(now.slice(5, 7)) - 1 + ui.month, first = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10), last = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10), from = monday(first), n = Math.ceil((daysBetween(from, last) + 1) / 7) * 7;
    const w = S().dishes.filter((d) => !d.hidden).map((d) => ({ d, l: lastMade(S(), d.id, addDays(now, 1)) })).filter((x) => x.l).sort((a, b) => (a.l < b.l ? -1 : 1))[0];
    return `<header class="head"><button class="round bare white" data-do="month" data-n="-1" aria-label="Month before">${ic('back')}</button><h1>${monthName(first)} ${first.slice(0, 4)}</h1><button class="round bare white" data-do="month" data-n="1" aria-label="Month after"${ui.month >= 1 ? ' disabled style="opacity:.4"' : ''}>${ic('next')}</button></header><main class="cal month">${holes}${cells(from, n, monthName(first))}</main><p class="hint" style="margin-bottom:16px">${w ? `Longest wait: <b>${esc(low(w.d.name))}</b>, last made on ${nice(w.l)}.` : 'Nothing saved yet. Tap a day to open its week and add what you ate.'}</p>${tabs('cooked')}`;
  },
  dishes() {
    const now = addDays(today(), 1), kind = { dal: isMain, sabji: (d) => d.role === 'sabji', breakfast: (d) => d.role === 'breakfast', all: () => true }, shown = S().dishes.filter((d) => !d.hidden);
    const list = shown.filter(kind[ui.filter]).map((d) => ({ d, l: lastMade(S(), d.id, now) })).sort((a, b) => (a.l ?? '9') < (b.l ?? '9') ? -1 : (a.l ?? '9') > (b.l ?? '9') ? 1 : 0);
    const about = (d) => [{ dal: 'Dal', full: 'Full lunch', sabji: 'Sabji', breakfast: 'Breakfast', sweet: 'Sweet' }[d.role], d.saturday ? 'Saturdays' : d.weekend ? 'weekends' : d.every <= 7 ? 'every week' : `every ${Math.round(d.every / 7)} weeks`, d.winter ? 'winter only' : '', d.alsoLunch ? 'sometimes lunch or dinner' : '', d.ahead ? 'can be made ahead' : ''].filter(Boolean).join(', ');
    return `<header class="top"><div><h1>Our dishes</h1><a class="round bare white" href="#colours" aria-label="Colours">${ic('gear')}</a><button class="add" data-do="dish">${ic('plus')}Add dish</button></div><div class="chips">${[['all', `All ${shown.length}`], ['dal', 'Dal'], ['sabji', 'Sabji'], ['breakfast', 'Breakfast']].map(([k, t]) => `<button class="chip" data-do="filter" data-k="${k}" aria-pressed="${ui.filter === k}">${t}</button>`).join('')}</div></header><main class="sheet" style="display:block">${list.map(({ d, l }) => { const n = l ? daysBetween(l, today()) : null; return `<button class="item" data-do="dish" data-id="${d.id}"><span><b>${esc(d.name)}</b>${about(d)}</span><em class="${n > d.every ? 'late' : ''}">${l ? (n ? ago(n) : 'today') : 'not saved yet'}</em></button>`; }).join('')}</main>${tabs('dishes')}`;
  },
  colours() {
    const T = [['turmeric', 'Green and turmeric', 'The app starts with this', '#0c5a45', '#f2b51d', '#a8401a', '#e3f0ea'], ['red', 'Green and red', 'Crisp, like a printed calendar', '#0c5a45', '#c4122e', '#c4122e', '#e3f0ea'], ['navy', 'Navy and turmeric', 'Modern, strong contrast', '#1c2f63', '#f2b51d', '#b03a12', '#e6eaf5'], ['maroon', 'Maroon and marigold', 'Rich and festive', '#7a1c3a', '#f2a71b', '#a84300', '#f8e8ec']];
    const mini = (m, a, o, l) => `<svg aria-hidden="true" width="72" height="90" viewBox="0 0 84 104"><rect width="84" height="104" fill="${m}"/><rect x="8" y="10" width="68" height="50" rx="2" fill="#fff"/><rect x="14" y="17" width="18" height="15" rx="2" fill="${m}"/><rect x="37" y="19" width="32" height="4" rx="2" fill="#222"/><rect x="37" y="27" width="22" height="4" rx="2" fill="${l}"/><rect x="14" y="42" width="38" height="11" rx="5" fill="${m}"/><circle cx="64" cy="47.5" r="6.5" fill="${a}"/><rect x="8" y="66" width="68" height="30" rx="2" fill="#fff"/><rect x="12" y="71" width="26" height="20" fill="${l}"/><rect x="42" y="71" width="16" height="20" fill="${m}"/><rect x="64" y="71" width="7" height="7" fill="${o}"/></svg>`;
    return `<header class="top"><div><a class="round bare white" href="#dishes" aria-label="Back to dishes">${ic('back')}</a><h1>Colours</h1></div><p style="margin-top:6px">This changes only your phone.</p></header><main class="sheet">${T.map(([k, n, w, ...c]) => `<button class="theme" data-do="theme" data-k="${k}" aria-pressed="${S().theme === k}">${mini(...c)}<span><b>${n}</b>${w}</span><span class="tick">${ic('check')}</span></button>`).join('')}</main>${tabs('dishes')}`;
  },
  talk() {
    const t = ui.talk, st = { speaking: ['Speaking', 'Tap the mic to answer now'], listening: ['Listening', t.add ? 'Say it, or use the buttons' : 'Answer, or ask for something else'], idle: ['Tap to talk', 'Or use the buttons'], none: ['Use the buttons', 'This browser cannot listen. Try Chrome.'] }[t.status];
    const chip = (x) => `<button class="chip" data-do="say" data-text="${esc(x)}">${esc(x)}</button>`;
    return `<header class="said"><button class="round bare white" data-do="home" aria-label="Back to today">${ic('back')}</button><span>${t.said ? `You said &ldquo;${esc(t.said)}&rdquo;` : ''}</span></header><main class="pad">${holes}<div class="answer" aria-live="polite"><h1>${esc(t.title)}</h1>${t.lines.map((l) => `<p>${esc(l)}</p>`).join('')}${t.buttons.length ? `<div class="pair wrap">${t.buttons.map((b, i) => `<button class="btn ${i || t.buttons.length > 3 ? 'line' : ''}" data-do="say" data-text="${esc(b[1])}">${esc(b[0])}</button>`).join('')}</div>` : ''}</div></main><section class="voice ${t.status}"><div><button class="round mic" data-do="mic" aria-label="Talk">${ic('mic')}</button><div><strong>${st[0]}</strong>${t.status === 'idle' && t.problem ? t.problem : st[1]}</div></div><div class="chips">${t.add ? `${t.add.name ? chip('Change name') : ''}<button class="chip" data-do="typedish">Type instead</button>${chip('Cancel')}` : ['Something quick', 'Different sabji', 'Different dal', 'Leftovers today', 'Eating out', 'Ordering in', 'Tell the cook'].map(chip).join('')}</div></section>`;
  },
};

function render() {
  let s = location.hash.slice(1) || 'today'; if (!screens[s] || (s === 'talk' && !ui.talk)) s = 'today';
  document.documentElement.dataset.theme = S().theme;
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--main').trim();
  $('#app').innerHTML = screens[s]();
}

// ---- Changes ----
const without = (o, k) => { const { [k]: _, ...rest } = o; return rest; };
function skip(date, ids) {
  const s = S(), pins = (s.pins[date] ?? []).filter((p) => !ids.includes(p));
  return { ...s, pins: pins.length ? { ...s.pins, [date]: pins } : without(s.pins, date), skips: { ...s.skips, [date]: [...(s.skips[date] ?? []), ...ids] } };
}
function skipBreakfast(date, id) { const s = skip(date, [id]); return { ...s, extras: { ...s.extras, [date]: without(s.extras[date] ?? {}, 'breakfast') } }; }
// Lunch plans live in `pins`; planned breakfasts and dinners in `extras`.
const plan = (date, ids, meal) => { const s = clearAway(S(), date, meal ?? 'lunch'); return meal === 'breakfast' || meal === 'dinner' ? { ...s, extras: { ...s.extras, [date]: { ...s.extras[date], [meal]: ids } } } : { ...s, pins: { ...s.pins, [date]: ids } }; };
function commit(date, ids, meal) {
  if (date > today()) return plan(date, ids, meal);
  const next = logMeal(S(), date, ids, false, meal ?? null);
  return meal === 'breakfast' || meal === 'dinner' ? next : { ...next, pins: without(S().pins, date) };
}
const commitText = (date, ids) => `${names(ids.map((i) => byId(S(), i)))} ${date > today() ? 'planned' : 'saved'} for ${when(date)}`;

// ---- Conversation ----
let turn = 0, micBlocked = false;
async function reply(title, lines, { buttons = [], spoken, proposal = null, pending = null, listenNext = true } = {}) {
  const id = ++turn; hush();
  Object.assign(ui.talk, { title, lines, buttons, proposal, pending, status: canListen ? 'speaking' : 'none' }); render();
  await speak(spoken ?? [title, ...lines].join('. '));
  if (id !== turn) return;
  if (listenNext && canListen && !micBlocked) return hear();
  if (canListen) { ui.talk.status = 'idle'; render(); }
}
async function hear() {
  const id = ++turn; hush(); ui.talk.status = 'listening'; ui.talk.problem = ''; render();
  const r = await listen(); if (id !== turn || location.hash !== '#talk') return;
  if (r.heard) return answer(r.heard);
  ui.talk.status = 'idle';
  const problem = { 'not-allowed': 'The microphone is turned off for this site. Allow it in the browser settings, or use the buttons.', 'service-not-allowed': 'This browser does not allow listening. Try Chrome, or use the buttons.', network: 'Listening needs the internet. The buttons still work.', 'audio-capture': 'No microphone was found. The buttons still work.' }[r.error];
  ui.talk.problem = problem ?? ''; micBlocked = Boolean(problem) && r.error !== 'network'; render();
}
function propose(date, opts, intro = '') {
  const x = suggest(S(), date, opts), ds = [x.main, x.sabji].filter(Boolean);
  if (!ds.length) return reply('Free day', ['Nothing is planned. Say any dish to save it.']);
  const lines = ds.map((d) => `${d.name}: ${low(whyText(x.why[d.id]))}.`);
  if (date === today() && x.main?.soak) lines.push(`${x.main.name} needs soaking the night before.`);
  return reply(`${names(ds)}?`, lines, { spoken: `${intro}For ${when(date)}: ${names(ds)}. ${lines.join(' ')} Shall we make this?`, proposal: { date, ids: ds.map((d) => d.id) }, buttons: [['Yes, make this', 'yes'], ['Another one', 'something else']] });
}
function saved(date, ids, meal) {
  save(commit(date, ids, meal));
  const soak = soakTonight(S(), today()), lines = [`${date > today() ? 'Planned' : 'Saved'} for ${when(date)}${meal ? `, ${meal}` : ''}.`];
  if (soak && date === today()) lines.push(`Soak ${low(soak.name)} tonight for tomorrow.`);
  return reply(names(ids.map((i) => byId(S(), i))), lines, { buttons: [['Done', 'stop'], ['Undo', 'undo']], listenNext: false });
}
function savedAway(date, meal, how) {
  save(setAway(S(), date, meal, how));
  const soak = date === today() && meal === 'lunch' ? soakTonight(S(), today()) : null;
  return reply(HOW[how], [`${date > today() ? 'Planned' : 'Saved'} for ${when(date)}, ${meal}.`, ...(meal === 'lunch' ? ['Dishes that were due stay due.'] : []), ...(soak ? [`Soak ${low(soak.name)} tonight for tomorrow.`] : [])], { buttons: [['Done', 'stop'], ['Undo', 'undo']], listenNext: false });
}
// Adding a dish asks one thing at a time. `add` holds what is known so far.
const OFTEN = { 7: 'every week', 14: 'every 2 weeks', 21: 'every 3 weeks', 35: 'about once a month' }, KIND = { dal: 'Dal', sabji: 'Sabji', full: 'Full lunch', breakfast: 'Breakfast', sweet: 'Sweet' };
function startAdd(known = {}) {
  if (!ui.talk) ui.talk = { said: '', title: '', lines: [], buttons: [], status: 'speaking' };
  ui.talk.add = { veg: [], ...known }; if (location.hash !== '#talk') location.hash = '#talk';
  return askNext();
}
function askNext(sorry = '') {
  const a = ui.talk.add, ask = (title, q, buttons = []) => reply(title, [sorry + q], { buttons, spoken: `${sorry}${a.name && !sorry ? title + '. ' : ''}${q}` });
  if (!a.name) return ask('New dish', 'What is it called?');
  if (!a.role) return ask(a.name, 'Is it a dal, a sabji, a full lunch, a breakfast or a sweet?', Object.values(KIND).map((k) => [k, k]));
  if (!a.every) return ask(a.name, a.role === 'dal' ? 'How often do you make it? Or is it only for Saturdays?' : 'How often do you make it?', [['Every week', 'every week'], ['Every 2 weeks', 'every 2 weeks'], ['Once a month', 'once a month'], a.role === 'dal' ? ['Only Saturdays', 'only Saturdays'] : ['Only in winter', 'only in winter']]);
  if (a.role === 'dal' && a.soak === undefined) return ask(a.name, 'Does it need soaking overnight?', [['Yes', 'yes'], ['No', 'no']]);
  const about = [KIND[a.role], a.saturday ? 'only on Saturdays' : OFTEN[a.every], a.winter ? 'only in winter' : '', a.soak ? 'soak overnight' : ''].filter(Boolean).join(', ');
  return reply(`Add ${low(a.name)}?`, [`${sorry}${about}.`], { buttons: [['Yes, add it', 'yes'], ['No', 'no']] });
}
function addAnswer(heard) {
  const t = ui.talk, a = t.add, first = (f) => { for (const h of heard) { const v = f(h); if (v !== null) return v; } return null; }, sorry = "Sorry, I didn't get that. ";
  if (/^\s*(cancel|stop)\b/i.test(heard[0])) { const back = a.date; t.add = null; if (back) return propose(back); hush(); turn++; location.hash = '#dishes'; return; }
  if (/change (the )?name|wrong name/i.test(heard[0])) { a.name = ''; return askNext(); }
  if (!a.name) {
    const got = readName(heard[0]); if (!got.name) return askNext(sorry);
    const same = sameName(got.name, S().dishes);
    if (same && !same.hidden) { t.add = null; return reply(same.name, ['That dish is already on your list.'], { listenNext: false, buttons: [['Done', 'stop'], ['Add another', 'add another dish']] }); }
    Object.assign(a, got); return askNext();
  }
  if (!a.role) { a.role = first(readKind); if (!a.role) return askNext(sorry); Object.assign(a, first(readOften)); }
  else if (!a.every) { const o = first(readOften); if (!o) return askNext(sorry); Object.assign(a, o); }
  else if (a.role === 'dal' && a.soak === undefined) { const y = first(readYesNo); if (y === null) return askNext(sorry); a.soak = y; }
  else {
    const y = first(readYesNo), k = first(readKind), o = first(readOften);
    if (k || o) { if (k) a.role = k; if (o) Object.assign(a, { saturday: false, winter: false }, o); }
    else if (y === null) return askNext(sorry);
    else return y ? finishAdd() : reply(`${a.name}: what should change?`, ['Say the new kind or how often. You can also change the name, or cancel.']);
  }
  if (a.role !== 'dal') { a.saturday = false; a.soak = undefined; }
  return askNext();
}
function finishAdd() {
  const { date, veg, ...a } = ui.talk.add, own = traits(a.name), old = sameName(a.name, S().dishes), id = old?.id ?? 'own-' + Date.now().toString(36);
  const dish = { id, aka: [], ...a, hidden: false, veg: [...new Set([...own.veg, ...veg])], like: own.like };
  ui.talk.add = null;
  save({ ...S(), dishes: old ? S().dishes.map((d) => (d.id === id ? { ...d, ...dish, aka: d.aka } : d)) : [...S().dishes, dish], veg: [...S().veg, ...veg.map((name) => ({ name, date: today() }))] });
  if (date) return make([id], date);
  return reply(a.name, ['Added to your dishes.'], { listenNext: false, buttons: [['Done', 'dishes'], ['Add another', 'add another dish'], ['Undo', 'undo']] });
}
function answer(heard) {
  if (ui.talk.add) { ui.talk.said = heard[0]; return addAnswer(heard); }
  if (/^add (a |another |new )*dish$/i.test(heard[0].trim())) return startAdd();
  if (heard[0] === 'dishes') { turn++; hush(); location.hash = '#dishes'; return; }
  const t = ui.talk, now = today(), date = t.proposal?.date ?? focusDay(S(), now); t.said = heard[0];
  const r = understand(heard, S().dishes), p = t.pending, L = (id) => byId(S(), id);
  if (p?.type === 'soak' && ['yes', 'other', 'reject'].includes(r.type)) return r.type === 'yes' ? saved(now, p.ids) : saved(addDays(now, 1), p.ids);
  if (p?.type === 'veg' && !['stop', 'undo', 'other', 'away'].includes(r.type)) {
    if (r.type === 'make') { const s = S(); store.set({ ...s, dishes: s.dishes.map((d) => (r.dishes.includes(d.id) ? { ...d, veg: [...d.veg, p.name] } : d)), veg: [...s.veg, { name: p.name, date: now }] }); return propose(date); }
    return startAdd({ name: readName((r.name ?? heard[0]).replace(/^(we (usually )?make|just) /i, '')).name, role: 'sabji', veg: [p.name], date });
  }
  if (p?.type === 'meal' && !['stop', 'undo'].includes(r.type)) { const m = heard.map(readMeal).find(Boolean); if (m) return p.how ? savedAway(p.date, m, p.how) : saved(p.date, p.ids, m); if (['unknown', 'yes', 'other'].includes(r.type)) return askMeal(p.ids, p.date, p.how); }
  switch (r.type) {
    case 'yes': return t.proposal ? saved(t.proposal.date, t.proposal.ids, t.proposal.breakfast ? 'breakfast' : 'lunch') : propose(date);
    case 'make': return make(r.dishes, r.day ? addDays(now, r.day) : t.proposal ? date : now, r.day, r.meal ?? (t.proposal?.breakfast ? 'breakfast' : undefined));
    case 'other': {
      if (t.proposal?.breakfast) { store.set(skipBreakfast(date, t.proposal.ids[0])); return offerBreakfast(date); }
      const x = suggest(S(), date), ids = [x.main, x.sabji].filter((d) => d && (!r.role || (r.role === 'sabji') === (d.role === 'sabji'))).map((d) => d.id);
      // A full lunch has no sabji to change, so change the lunch itself.
      if (!ids.length && x.main) ids.push(x.main.id);
      store.set(skip(date, [...ids, ...(r.role ? [] : t.proposal?.ids ?? [])])); return propose(date);
    }
    case 'reject': store.set(skip(date, r.dishes)); return propose(date);
    case 'quick': return propose(date, { quick: true });
    case 'bought': store.set({ ...S(), veg: [...S().veg.filter((v) => !r.veg.includes(v.name)), ...r.veg.map((name) => ({ name, date: now }))] }); return propose(date, {}, `Good, ${join(r.veg)} at home. `);
    case 'finished': store.set({ ...S(), veg: S().veg.filter((v) => !r.veg.includes(v.name)) }); return reply(cap(join(r.veg)), ['Marked as finished.'], { listenNext: false, buttons: [['Done', 'stop'], ['Undo', 'undo']] });
    case 'unknownVeg': return reply(`${cap(r.name)}?`, [`What do you make with ${r.name}?`], { pending: { type: 'veg', name: r.name } });
    case 'newDish': return startAdd({ name: cap(r.name), date });
    case 'away': {
      // "We ate out" is about today; "eating out" may answer the suggestion on screen.
      const on = r.day ? addDays(now, r.day) : t.proposal && !r.past ? date : now, meal = r.meal ?? (t.proposal && !r.past ? (t.proposal.breakfast ? 'breakfast' : 'lunch') : null);
      return meal ? savedAway(on, meal, r.how) : askMeal([], on, r.how);
    }
    case 'leftovers': {
      save(logMeal(S(), now, [], true)); const b = aheadFor(addDays(now, 1));
      return reply('Leftovers today', ['Saved. Those dishes stay due.', ...(b ? [`The cook could make ${low(b.name)} for tomorrow's breakfast.`] : [])], { listenNext: false, buttons: [['Done', 'stop'], ['Undo', 'undo']] });
    }
    case 'breakfast': return offerBreakfast(bfDay());
    case 'last': { const d = L(r.dishes[0]), l = lastMade(S(), d.id, addDays(now, 1)); return reply(d.name, [l ? `Last made ${l === now ? 'today' : ago(daysBetween(l, now))}, on ${nice(l)}.` : 'Not saved in the app yet.'], { buttons: [['Make it', `make ${d.name}`]] }); }
    case 'cook': {
      const f = lunchDone(S(), now) ? { left: S().days[now]?.leftovers, gone: awayOn(S(), now, 'lunch'), ds: dishesOn(S(), now) } : { ds: ((x) => [x.main, x.sabji].filter(Boolean))(suggest(S(), now)) }, b = aheadFor(addDays(now, 1)), soak = soakTonight(S(), now);
      return reply('For the cook', [f.gone ? 'Today: no lunch to make.' : f.left ? 'Today: leftovers, no lunch to make.' : f.ds.length ? `Today: ${names(f.ds)}.` : 'Today: nothing planned.', ...(b ? [`Tomorrow's breakfast, if there is time: ${low(b.name)}.`] : []), ...(soak ? [`Soak tonight: ${low(soak.name)}.`] : [])], { listenNext: false, buttons: [['Done', 'stop']] });
    }
    case 'undo': return store.undo() ? reply('Undone', ['Your last change was taken back.'], { listenNext: false, buttons: [['Done', 'stop']] }) : reply('Nothing to undo', [], { listenNext: false });
    case 'stop': return home();
    case 'due': return propose(date);
    default: return reply("I didn't get that", ['Say a dish, "something else", or "different sabji".'], { proposal: t.proposal, buttons: t.buttons });
  }
}
function offerBreakfast(date) {
  const gone = awayText(date, 'breakfast'); if (gone) return reply(gone, [`For breakfast ${when(date)}. Say a dish if you want to cook instead.`], { buttons: [['Done', 'stop']] });
  const b = breakfast(S(), date); if (!b) return reply('No breakfasts yet', ['Add some on the Dishes screen.']);
  const l = lastMade(S(), b.id, date);
  return reply(`${b.name}?`, [`For breakfast ${when(date)}.`, l ? `Last made ${ago(daysBetween(l, date))}.` : 'Not saved in the app yet.'], { proposal: { date, ids: [b.id], breakfast: true }, buttons: [['Yes, make this', 'yes'], ['Another one', 'something else']] });
}
function askMeal(ids, date, how) {
  const what = how ? HOW[how] : names(ids.map((i) => byId(S(), i)));
  return reply(what, [`Is that for breakfast, lunch or dinner ${when(date)}?`], { pending: { type: 'meal', ids, date, how }, buttons: [['Breakfast', 'breakfast'], ['Lunch', 'lunch'], ['Dinner', 'dinner']] });
}
function make(ids, date, day = 0, meal = undefined) {
  if (meal === 'breakfast' || meal === 'dinner') return saved(date, ids, meal);
  const chosen = ids.map((i) => byId(S(), i));
  if (chosen.every((d) => d.role === 'breakfast')) return meal === 'lunch' ? saved(date, ids, 'lunch') : chosen.some((d) => d.alsoLunch) ? askMeal(ids, date) : saved(date, ids, 'breakfast');
  const ds = ids.map((i) => byId(S(), i)), x = suggest(S(), date), main = ds.find(isMain), sabji = ds.find((d) => d.role === 'sabji');
  if (date === today() && !lunchDone(S(), date) && main?.soak && day === 0) {
    const full = sabji || main.role === 'full' ? ids : [...ids, x.sabji?.id].filter(Boolean);
    return reply(`Is ${low(main.name)} soaked?`, ['It needs soaking the night before.', 'If not, I can plan it for tomorrow.'], { pending: { type: 'soak', ids: full }, buttons: [['Yes, soaked', 'yes'], ['Make it tomorrow', 'no']] });
  }
  if (date < today() || (main && sabji) || main?.role === 'full' || (!main && !sabji) || lunchDone(S(), date)) return saved(date, ids);
  const both = [...ids, main ? x.sabji?.id : x.main?.role === 'full' ? null : x.main?.id].filter(Boolean);
  return both.length === ids.length ? saved(date, ids) : reply(`${names(both.map((i) => byId(S(), i)))}?`, [`I kept ${low(byId(S(), both.at(-1)).name)} with it.`], { proposal: { date, ids: both }, buttons: [['Yes, make this', 'yes'], ['Another one', main ? 'different sabji' : 'different dal']] });
}
function home() { turn++; hush(); location.hash = '#today'; render(); }

// ---- Sheets ----
function openSheet(html) { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
function editDay(date) {
  const now = today(), future = date > now, p = future ? suggest(S(), date) : null, on = new Set(future ? [...[p.main, p.sabji].filter(Boolean).map((d) => `${d.id}|lunch`), ...['breakfast', 'dinner'].flatMap((m) => (S().extras[date]?.[m] ?? []).map((i) => `${i}|${m}`))] : dishesOn(S(), date).map((d) => `${d.id}|${mealOf(S(), date, d)}`));
  const awayPicks = (m) => ['out', 'order'].map((h) => `<label class="pick"><input type="checkbox" name="away" value="${h}|${m}"${awayOn(S(), date, m) === h ? ' checked' : ''}>${h === 'out' && !future ? 'Ate out' : HOW[h]}</label>`).join('');
  const group = (t, f, m) => { const key = (d) => `${d.id}|${m}`, l = S().dishes.filter((d) => (f(d) && !d.hidden) || on.has(key(d))); return l.length || m !== 'sweet' ? `<p class="group">${t}</p>${m === 'sweet' ? '' : awayPicks(m)}${l.map((d) => `<label class="pick"><input type="checkbox" name="d" value="${key(d)}"${on.has(key(d)) ? ' checked' : ''}>${esc(d.name)}</label>`).join('')}` : ''; };
  openSheet(`<form data-form="day" data-date="${date}"><h2>${DAYS[weekday(date)]}, ${nice(date)}</h2><p>${future ? 'What do you want to plan?' : 'What did you eat?'}</p>${future ? '' : `<label class="pick"><input type="checkbox" name="left" value="left|lunch"${S().days[date]?.leftovers ? ' checked' : ''}>Leftovers for lunch</label>`}${group('Lunch', (d) => isMain(d) || d.role === 'sabji' || d.alsoLunch, 'lunch')}${group('Breakfast', (d) => d.role === 'breakfast', 'breakfast')}${future ? '' : group('Sweet', (d) => d.role === 'sweet', 'sweet')}${`<details${[...on].some((k) => k.endsWith('|dinner')) || awayOn(S(), date, 'dinner') ? ' open' : ''}><summary class="group">Dinner</summary>${group('', (d) => d.role !== 'sweet', 'dinner')}</details>`}<div class="foot pair"><button class="btn line" type="button" data-do="close">Cancel</button><button class="btn">Save</button></div></form>`);
}
function notCook(date, meal) {
  const b = (k, t) => `<button class="btn line" data-do="away" data-date="${date}" data-meal="${meal}" data-how="${k}">${t}</button>`;
  openSheet(`<div class="nocook"><h2>${cap(meal)} ${when(date)}</h2><p>What will you have instead?</p><div class="choices">${b('out', 'Eating out')}${b('order', 'Food delivered')}${meal === 'lunch' && date === today() ? b('left', 'Leftovers') : ''}</div><div class="foot"><button class="btn" data-do="close">Cancel</button></div></div>`);
}
function editDish(id, draft = {}) {
  const d = byId(S(), id) ?? { name: '', role: 'sabji', every: 7, ...Object.fromEntries(Object.entries(draft).filter(([, v]) => v)) }, opt = (v, t, c) => `<option value="${v}"${v === c ? ' selected' : ''}>${t}</option>`, box = (n, t, c) => `<label class="pick"><input type="checkbox" name="${n}"${c ? ' checked' : ''}>${t}</label>`;
  const every = [7, 14, 21, 35].includes(d.every) ? d.every : 14;
  openSheet(`<form data-form="dish" data-id="${id ?? ''}"><h2>${id ? 'Change dish' : 'Add a dish'}</h2><label class="field">Name<input name="name" required maxlength="40" autocomplete="off" value="${esc(d.name)}"></label><label class="field">Kind<select name="role">${opt('dal', 'Dal', d.role)}${opt('sabji', 'Sabji', d.role)}${opt('full', 'Full lunch on its own', d.role)}${opt('breakfast', 'Breakfast', d.role)}${opt('sweet', 'Sweet', d.role)}</select></label><label class="field">How often<select name="every">${opt(7, 'Every week', every)}${opt(14, 'Every 2 weeks', every)}${opt(21, 'Every 3 weeks', every)}${opt(35, 'About once a month', every)}</select></label>${box('saturday', 'Suggest only on Saturdays (dal)', d.saturday)}${box('winter', 'Winter only', d.winter)}${box('soak', 'Needs soaking overnight', d.soak)}${box('alsoLunch', 'Sometimes for lunch too (breakfast)', d.alsoLunch)}${box('quick', 'Quick to make', d.quick)}<div class="foot"><div class="pair"><button class="btn line" type="button" data-do="close">Cancel</button><button class="btn">Save</button></div>${id ? `<button class="link" type="button" data-do="hide" data-id="${id}">Remove this dish</button>` : ''}</div></form>`);
}

const actions = {
  talk() { ui.talk = { said: '', title: '', lines: [], buttons: [], status: 'speaking' }; location.hash = '#talk'; propose(focusDay(S(), today()), {}, 'Aaj kya banega? '); },
  mic() { if (canListen) hear(); }, say(e) { answer([e.text]); }, home,
  skip(e) { save(skip(e.date, [e.id])); },
  accept(e) { const x = suggest(S(), e.date), ids = [x.main, x.sabji].filter(Boolean).map((d) => d.id), text = commitText(e.date, ids); save(commit(e.date, ids, 'lunch'), text); },
  bfyes(e) { save(commit(e.date, [e.id], 'breakfast'), `${byId(S(), e.id).name} ${e.date > today() ? 'planned' : 'saved'} for breakfast ${when(e.date)}`); },
  bfskip(e) { save(skipBreakfast(e.date, e.id)); },
  notcook(e) { notCook(e.date, e.meal); },
  away(e) { $('#sheet').close(); save(e.how === 'left' ? logMeal(S(), e.date, [], true) : setAway(S(), e.date, e.meal, e.how), `${HOW[e.how] ?? 'Leftovers'}: ${e.meal} ${when(e.date)}`); },
  cookit(e) { save(clearAway(S(), e.date, e.meal)); },
  undo() { store.undo(); $('#toast').classList.remove('on'); render(); },
  week(e) { ui.week = Math.min(8, ui.week + Number(e.n)); render(); }, month(e) { ui.month = Math.min(1, ui.month + Number(e.n)); render(); },
  openweek(e) { ui.week = Math.min(8, Math.round(daysBetween(monday(today()), monday(e.date)) / 7)); location.hash = '#week'; scrollTo(0, 0); },
  openmonth(e) { const n = today(), at = addDays(e.date, e.date > n ? 0 : 6) > n && e.date <= n ? n : e.date; ui.month = Math.min(1, (Number(at.slice(0, 4)) - Number(n.slice(0, 4))) * 12 + Number(at.slice(5, 7)) - Number(n.slice(5, 7))); location.hash = '#cooked'; },
  lastweek() { ui.week = -1; location.hash = '#week'; },
  filter(e) { ui.filter = e.k; render(); }, theme(e) { store.set({ ...S(), theme: e.k }, { undoable: false }); render(); },
  edit(e) { editDay(e.date); }, dish(e) { if (e.id) return editDish(e.id); if (!canListen || micBlocked) return editDish(); ui.talk = null; startAdd(); },
  typedish() { const a = ui.talk?.add ?? {}; turn++; hush(); location.hash = '#dishes'; editDish(undefined, a); }, close() { $('#sheet').close(); },
  hide(e) { const d = byId(S(), e.id); $('#sheet').close(); save({ ...S(), dishes: S().dishes.map((x) => (x.id === e.id ? { ...x, hidden: true } : x)) }, `${d.name} removed. Its history is kept.`); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) actions[b.dataset.do]({ ...b.dataset }); });
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, v = new FormData(f), { form, date, id } = f.dataset;
  if (form === 'day') {
    const picked = v.getAll('d').map((k) => k.split('|')), ids = picked.map(([i]) => i), left = v.has('left'), s = S(), gone = v.getAll('away').map((k) => k.split('|')), mark = (x) => gone.reduce((a, [h, m]) => setAway(a, date, m, h), x); $('#sheet').close();
    if (date > today()) {
      const of = (m) => picked.filter(([, x]) => x === m).map(([i]) => i), lunch = of('lunch'), extra = Object.fromEntries(['breakfast', 'dinner'].map((m) => [m, of(m)]).filter(([, l]) => l.length));
      return save(mark({ ...s, away: without(s.away, date), pins: lunch.length ? { ...s.pins, [date]: lunch } : without(s.pins, date), extras: Object.keys(extra).length ? { ...s.extras, [date]: extra } : without(s.extras, date) }), `Plan changed for ${when(date)}`);
    }
    const base = { ...s, away: without(s.away, date), days: without(s.days, date), pins: without(s.pins, date) };
    let next = left ? logMeal(base, date, [], true) : base;
    for (const m of ['breakfast', 'lunch', 'sweet', 'dinner']) { const l = picked.filter(([, x]) => x === m).map(([i]) => i); if (l.length) next = logMeal(next, date, l, left && m === 'lunch', m); }
    return save(mark(next), `Saved for ${when(date)}`);
  }
  const name = v.get('name').trim(); if (!name) return;
  const same = S().dishes.find((d) => d.id !== id && d.name.toLowerCase() === name.toLowerCase()); 
  if (same) {
    if (!same.hidden) { const i = f.elements.name; i.setCustomValidity(`${same.name} is already on your list.`); i.reportValidity(); i.oninput = () => i.setCustomValidity(''); return; }
    $('#sheet').close(); return save({ ...S(), dishes: S().dishes.map((d) => (d === same ? { ...d, hidden: false } : d)) }, `${same.name} is back on your list`);
  }
  const change = { name, role: v.get('role'), every: Number(v.get('every')), saturday: v.has('saturday') && v.get('role') === 'dal', winter: v.has('winter'), soak: v.has('soak'), alsoLunch: v.has('alsoLunch') && v.get('role') === 'breakfast', quick: v.has('quick') }, s = S();
  $('#sheet').close();
  save({ ...s, dishes: id ? s.dishes.map((d) => (d.id === id ? { ...d, ...change } : d)) : [...s.dishes, { id: 'own-' + Date.now().toString(36), aka: [], ...traits(name), ...change }] }, `${name} saved`);
});
// In the day sheet a meal is either cooked or not, so ticking one unticks the other.
document.addEventListener('change', (e) => {
  const x = e.target; if (!x.checked || !['d', 'away', 'left'].includes(x.name)) return;
  const meal = x.value.split('|')[1];
  for (const o of x.form.querySelectorAll('input[name=d],input[name=away],input[name=left]')) if (o !== x && o.value.endsWith('|' + meal) && (x.name === 'away' || o.name === 'away')) o.checked = false;
});
addEventListener('hashchange', () => { if (location.hash !== '#talk') { turn++; hush(); } render(); scrollTo(0, 0); });
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (document.hidden) { turn++; hush(); if (ui.talk && canListen) ui.talk.status = 'idle'; } else if (today() !== shownDay || location.hash === '#talk') { shownDay = today(); render(); } });
store.load(); render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
