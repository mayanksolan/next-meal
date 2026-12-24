// The conversation: what the app says, what it is waiting for, and what an answer does.
// It has no screen code. The Talk screen draws the value of `talk`.
import * as store from './store.js';
import { tiny } from './tiny.js';
import { save } from './save.js';
import { go, route } from './route.js';
import { browserName, canListen, hush, listen, speak, tryMic } from './voice.js';
import { addDays, breakfast, byId, daysBetween, dishesOn, focusDay, isMain, lastMade, logMeal, lunchDone, awayOn, setAway, soakTonight, suggest } from '../logic/rules.js';
import { understand, readMeal } from '../logic/understand.js';
import { readName, readKind, readOften, readYesNo, traits, sameName } from '../logic/adddish.js';
import { ago, nice, today, when } from '../logic/dates.js';
import { cap, join, low, names } from '../logic/words.js';
import { HOW, KIND, aheadFor, awayText, breakfastDate, commit, skip, skipBreakfast, whyText } from '../logic/household.js';

const S = store.get, dish = (id) => byId(S(), id), dishes = (ids) => ids.map(dish);
const EMPTY = { said: '', title: '', lines: [], buttons: [], status: 'speaking', proposal: null, pending: null, add: null, problem: '', hearing: '' };

export const talk = tiny(null);
const update = (change) => talk.set({ ...talk.get(), ...change });

// Each new line or answer takes the next turn, so a late reply from an old turn is ignored.
let turn = 0, micBlocked = false;
const quiet = () => { turn++; hush(); };

// ---- Opening and closing ----
export const micWorks = () => canListen && !micBlocked;
export function start() {
  micBlocked = false;
  talk.set(EMPTY); go('talk');
  // The suggestion is there to read. Whoever tapped the mic wants to speak, so listen at once.
  propose(focusDay(S(), today()), { silent: true });
}
export function startAdding() { talk.set(null); startAdd(); }
export function leave() { quiet(); }
export function pause() { quiet(); if (talk.get() && canListen) update({ status: 'idle' }); }
export function home() { quiet(); go('today'); }
// Hands over what is known about a new dish, for typing the rest.
export function stopToType() { const known = talk.get()?.add ?? {}; quiet(); go('dishes'); return known; }

// ---- Speaking and listening ----
const DONE = ['Done', 'stop'], UNDO = ['Undo', 'undo'], CHOOSE = [['Yes, make this', 'yes'], ['Another one', 'something else']];

async function reply(title, lines, { buttons = [], spoken, proposal = null, pending = null, listenNext = true, silent = false } = {}) {
  const id = ++turn; hush();
  update({ title, lines, buttons, proposal, pending, status: canListen ? 'speaking' : 'none' });
  if (!silent) await speak(spoken ?? [title, ...lines].join('. '));
  if (id !== turn) return;
  if (listenNext && micWorks()) return hear();
  if (canListen) update({ status: 'idle' });
}
const BLOCKED = ['not-allowed', 'service-not-allowed', 'audio-capture', 'no-start'];
const PROBLEMS = {
  'no-speech': 'I did not hear anything. Tap the mic and try again.',
  'no-start': () => `The microphone works, but ${browserName()} did not start listening. Type below, or tap the mic on your keyboard.`,
  'not-allowed': 'The microphone is turned off for this site. Allow it in the browser settings, or use the buttons.',
  'service-not-allowed': 'This browser does not allow listening. Try Chrome, or use the buttons.',
  network: 'Listening needs the internet. The buttons still work.',
  aborted: 'The phone stopped listening. A call or another app may be using the microphone.',
  'audio-capture': 'No microphone was found. The buttons still work.',
};
export async function hear() {
  if (!canListen) return;
  const id = ++turn, tell = ({ on, words }) => { if (id === turn) update(on ? { status: 'listening' } : { hearing: words }); };
  update({ status: 'starting', problem: '', hearing: '' });
  let r = await listen(tell);
  // Phones give up after a short silence. Give people a second chance to answer.
  if (r.error === 'no-speech' && id === turn && route() === 'talk') r = await listen(tell);
  // Nothing started. See whether it is the microphone or the speech service, and try once more.
  if (r.error === 'no-start' && id === turn && route() === 'talk') { const error = await tryMic(); r = error ? { error } : id === turn ? await listen(tell) : r; }
  if (id !== turn || route() !== 'talk') return;
  if (r.heard) return answer(r.heard);
  const known = PROBLEMS[r.error], problem = (typeof known === 'function' ? known() : known) ?? `Listening stopped (${r.error}). Tap the mic to try again.`;
  micBlocked = BLOCKED.includes(r.error);
  update({ status: 'idle', problem });
}

// ---- Suggesting ----
function propose(date, { silent, ...options } = {}, intro = '') {
  const x = suggest(S(), date, options), ds = [x.main, x.sabji].filter(Boolean);
  if (!ds.length) return reply('Free day', ['Nothing is planned. Say any dish to save it.'], { silent });
  const lines = ds.map((d) => `${d.name}: ${low(whyText(x.why[d.id]))}.`);
  // Only what is worth hearing is read out: nobody can answer while the phone is speaking.
  const aloud = lines.filter((_, i) => x.why[ds[i].id].last || x.why[ds[i].id].veg);
  if (date === today() && x.main?.soak) for (const l of [lines, aloud]) l.push(`${x.main.name} needs soaking the night before.`);
  return reply(`${names(ds)}?`, lines, { spoken: `${intro}For ${when(date)}: ${names(ds)}. ${aloud.join(' ')} Shall we make this?`, silent, proposal: { date, ids: ds.map((d) => d.id) }, buttons: CHOOSE });
}
function offerBreakfast(date) {
  const gone = awayText(S(), date, 'breakfast');
  if (gone) return reply(gone, [`For breakfast ${when(date)}. Say a dish if you want to cook instead.`], { buttons: [DONE] });
  const b = breakfast(S(), date);
  if (!b) return reply('No breakfasts yet', ['Add some on the Dishes screen.']);
  const last = lastMade(S(), b.id, date);
  return reply(`${b.name}?`, [`For breakfast ${when(date)}.`, last ? `Last made ${ago(daysBetween(last, date))}.` : 'Not saved in the app yet.'], { proposal: { date, ids: [b.id], breakfast: true }, buttons: CHOOSE });
}

// ---- Saving ----
function saved(date, ids, meal, s = S()) {
  save(commit(s, date, ids, meal));
  const soak = soakTonight(S(), today()), lines = [`${date > today() ? 'Planned' : 'Saved'} for ${when(date)}${meal ? `, ${meal}` : ''}.`];
  if (soak && date === today()) lines.push(`Soak ${low(soak.name)} tonight for tomorrow.`);
  return reply(names(dishes(ids)), lines, { buttons: [DONE, UNDO], listenNext: false });
}
function savedAway(date, meal, how) {
  save(setAway(S(), date, meal, how));
  const lunch = meal === 'lunch', soak = date === today() && lunch ? soakTonight(S(), today()) : null;
  const lines = [`${date > today() ? 'Planned' : 'Saved'} for ${when(date)}, ${meal}.`];
  if (lunch) lines.push('Dishes that were due stay due.');
  if (soak) lines.push(`Soak ${low(soak.name)} tonight for tomorrow.`);
  return reply(HOW[how], lines, { buttons: [DONE, UNDO], listenNext: false });
}
function askMeal(ids, date, how) {
  return reply(how ? HOW[how] : names(dishes(ids)), [`Is that for breakfast, lunch or dinner ${when(date)}?`], { pending: { type: 'meal', ids, date, how }, buttons: [['Breakfast', 'breakfast'], ['Lunch', 'lunch'], ['Dinner', 'dinner']] });
}
// Someone named a dish. Save it, or first settle the meal, the soaking or what goes with it.
function make(ids, date, day = 0, meal = undefined, doing = false) {
  if (meal === 'breakfast' || meal === 'dinner') return saved(date, ids, meal);
  const ds = dishes(ids);
  if (ds.every((d) => d.role === 'breakfast')) {
    if (meal === 'lunch') return saved(date, ids, 'lunch');
    return ds.some((d) => d.alsoLunch) ? askMeal(ids, date) : saved(date, ids, 'breakfast');
  }
  const x = suggest(S(), date), main = ds.find(isMain), sabji = ds.find((d) => d.role === 'sabji'), whole = main?.role === 'full';
  if (date === today() && !lunchDone(S(), date) && main?.soak && day === 0 && !doing) {
    const full = sabji || whole ? ids : [...ids, x.sabji?.id].filter(Boolean);
    return reply(`Is ${low(main.name)} soaked?`, ['It needs soaking the night before.', 'If not, I can plan it for tomorrow.'], { pending: { type: 'soak', ids: full }, buttons: [['Yes, soaked', 'yes'], ['Make it tomorrow', 'no']] });
  }
  if (date < today() || (main && sabji) || whole || (!main && !sabji) || lunchDone(S(), date)) return saved(date, ids);
  const partner = main ? x.sabji : x.main?.role === 'full' ? null : x.main;
  if (!partner) return saved(date, ids);
  const both = [...ids, partner.id];
  return reply(`${names(dishes(both))}?`, [`I kept ${low(partner.name)} with it.`], { proposal: { date, ids: both }, buttons: [['Yes, make this', 'yes'], ['Another one', main ? 'different sabji' : 'different dal']] });
}

// Someone named a dish that is on the list together with one that is not.
function makeWithNew(r, date, meal) {
  const ds = dishes(r.dishes), name = cap(r.more[0]), main = ds.find(isMain), soak = !r.doing && date === today() && main?.soak;
  const role = /\b(dal|daal)\b/i.test(name) ? 'dal' : ds.every((d) => d.role === 'breakfast') ? 'breakfast' : ds.some((d) => d.role === 'sabji') ? 'dal' : 'sabji';
  return reply(`${names([...ds, { name }])}?`, [`${name} is new. I'll add it as a ${role}.`, ...(soak ? [`${main.name} needs soaking the night before.`] : [])], {
    pending: { type: 'both', request: r, name, role, date, meal }, buttons: [['Yes, save both', 'yes'], [`Only ${low(ds[0].name)}`, 'no']],
  });
}

// ---- Adding a dish, one question at a time ----
const OFTEN = { 7: 'every week', 14: 'every 2 weeks', 21: 'every 3 weeks', 35: 'about once a month' }, SORRY = "Sorry, I didn't get that. ";
const know = (more) => update({ add: { ...talk.get().add, ...more } });

function startAdd(known = {}) {
  if (!talk.get()) talk.set(EMPTY);
  update({ add: { veg: [], ...known } });
  if (route() !== 'talk') go('talk');
  return askNext();
}
function askNext(sorry = '') {
  const a = talk.get().add, ask = (title, q, buttons = []) => reply(title, [sorry + q], { buttons, spoken: `${sorry}${a.name && !sorry ? title + '. ' : ''}${q}` });
  if (!a.name) return ask('New dish', 'What is it called?');
  if (!a.role) return ask(a.name, 'Is it a dal, a sabji, a full lunch, a breakfast or a sweet?', Object.values(KIND).map((k) => [k, k]));
  if (!a.every) return ask(a.name, a.role === 'dal' ? 'How often do you make it? Or is it only for Saturdays?' : 'How often do you make it?', [['Every week', 'every week'], ['Every 2 weeks', 'every 2 weeks'], ['Once a month', 'once a month'], a.role === 'dal' ? ['Only Saturdays', 'only Saturdays'] : ['Only in winter', 'only in winter']]);
  if (a.role === 'dal' && a.soak === undefined) return ask(a.name, 'Does it need soaking overnight?', [['Yes', 'yes'], ['No', 'no']]);
  const about = [KIND[a.role], a.saturday ? 'only on Saturdays' : OFTEN[a.every], a.winter && 'only in winter', a.soak && 'soak overnight'].filter(Boolean).join(', ');
  return reply(`Add ${low(a.name)}?`, [`${sorry}${about}.`], { buttons: [['Yes, add it', 'yes'], ['No', 'no']] });
}
function addAnswer(heard) {
  const a = talk.get().add, first = (read) => { for (const h of heard) { const v = read(h); if (v !== null) return v; } return null; };
  if (/^\s*(cancel|stop)\b/i.test(heard[0])) {
    update({ add: null });
    if (a.date) return propose(a.date);
    quiet(); return go('dishes');
  }
  if (/change (the )?name|wrong name/i.test(heard[0])) { know({ name: '' }); return askNext(); }
  if (!a.name) {
    const got = readName(heard[0]);
    if (!got.name) return askNext(SORRY);
    const same = sameName(got.name, S().dishes);
    if (same && !same.hidden) { update({ add: null }); return reply(same.name, ['That dish is already on your list.'], { listenNext: false, buttons: [DONE, ['Add another', 'add another dish']] }); }
    know(got); return askNext();
  }
  if (!a.role) {
    const role = first(readKind);
    if (!role) return askNext(SORRY);
    know({ role, ...first(readOften) });
  } else if (!a.every) {
    const often = first(readOften);
    if (!often) return askNext(SORRY);
    know(often);
  } else if (a.role === 'dal' && a.soak === undefined) {
    const soak = first(readYesNo);
    if (soak === null) return askNext(SORRY);
    know({ soak });
  } else {
    const yes = first(readYesNo), role = first(readKind), often = first(readOften);
    if (role || often) know({ ...(role && { role }), ...(often && { saturday: false, winter: false, ...often }) });
    else if (yes === null) return askNext(SORRY);
    else return yes ? finishAdd() : reply(`${a.name}: what should change?`, ['Say the new kind or how often. You can also change the name, or cancel.']);
  }
  if (talk.get().add.role !== 'dal') know({ saturday: false, soak: undefined });
  return askNext();
}
// The list with a new dish on it, or with one that had been removed back again.
function withDish(s, a, veg = []) {
  const own = traits(a.name), old = sameName(a.name, s.dishes), id = old?.id ?? 'own-' + Date.now().toString(36);
  const added = { id, aka: [], ...a, hidden: false, veg: [...new Set([...own.veg, ...veg])], like: own.like };
  return [{ ...s, dishes: old ? s.dishes.map((d) => (d.id === id ? { ...d, ...added, aka: d.aka } : d)) : [...s.dishes, added] }, id];
}
function finishAdd() {
  const { date, veg, ...a } = talk.get().add, [s, id] = withDish(S(), a, veg);
  update({ add: null });
  save({ ...s, veg: [...s.veg, ...veg.map((name) => ({ name, date: today() }))] });
  if (date) return make([id], date);
  return reply(a.name, ['Added to your dishes.'], { listenNext: false, buttons: [['Done', 'dishes'], ['Add another', 'add another dish'], UNDO] });
}

// ---- Answers to a question the app has just asked. Returns undefined to treat it as a new request. ----
function answerPending(p, r, heard, date) {
  const now = today();
  if (p.type === 'soak' && ['yes', 'other', 'reject'].includes(r.type)) return saved(r.type === 'yes' ? now : addDays(now, 1), p.ids);
  if (p.type === 'both' && r.type === 'yes') {
    const [s, id] = withDish(S(), { name: p.name, role: p.role, every: 14 });
    return saved(p.date, [...p.request.dishes, id], p.meal, s);
  }
  if (p.type === 'both' && ['other', 'reject'].includes(r.type)) return make(p.request.dishes, p.date, p.request.day, p.meal, true);
  if (p.type === 'veg' && !['stop', 'undo', 'other', 'away'].includes(r.type)) {
    if (r.type !== 'make') return startAdd({ name: readName((r.name ?? heard[0]).replace(/^(we (usually )?make|just) /i, '')).name, role: 'sabji', veg: [p.name], date });
    const s = S();
    store.set({ ...s, dishes: s.dishes.map((d) => (r.dishes.includes(d.id) ? { ...d, veg: [...d.veg, p.name] } : d)), veg: [...s.veg, { name: p.name, date: now }] });
    return propose(date);
  }
  if (p.type === 'meal' && !['stop', 'undo'].includes(r.type)) {
    const meal = heard.map(readMeal).find(Boolean);
    if (meal) return p.how ? savedAway(p.date, meal, p.how) : saved(p.date, p.ids, meal);
    if (['unknown', 'yes', 'other'].includes(r.type)) return askMeal(p.ids, p.date, p.how);
  }
  return undefined;
}

// ---- Requests, by the type `understand` gives them ----
// Each gets the request, and `at`: today, the day being talked about, and what was proposed.
const requests = {
  yes: (r, { date, proposal: p }) => (p ? saved(p.date, p.ids, p.breakfast ? 'breakfast' : 'lunch') : propose(date)),
  make(r, { now, date, proposal: p }) {
    // "We are making" and "we made" are about today, whichever day is on screen.
    const on = r.day ? addDays(now, r.day) : p && !r.doing ? date : now, meal = r.meal ?? (p?.breakfast && on === date ? 'breakfast' : undefined);
    return r.more ? makeWithNew(r, on, meal) : make(r.dishes, on, r.day, meal, r.doing);
  },
  other(r, { date, proposal: p }) {
    if (p?.breakfast) { store.set(skipBreakfast(S(), date, p.ids[0])); return offerBreakfast(date); }
    const x = suggest(S(), date), ids = [x.main, x.sabji].filter((d) => d && (!r.role || (r.role === 'sabji') === (d.role === 'sabji'))).map((d) => d.id);
    // A full lunch has no sabji to change, so change the lunch itself.
    if (!ids.length && x.main) ids.push(x.main.id);
    store.set(skip(S(), date, [...ids, ...(r.role ? [] : p?.ids ?? [])]));
    return propose(date);
  },
  reject(r, { date }) { store.set(skip(S(), date, r.dishes)); return propose(date); },
  quick: (r, { date }) => propose(date, { quick: true }),
  due: (r, { date }) => propose(date),
  breakfast: () => offerBreakfast(breakfastDate(S())),
  bought(r, { now, date }) {
    store.set({ ...S(), veg: [...S().veg.filter((v) => !r.veg.includes(v.name)), ...r.veg.map((name) => ({ name, date: now }))] });
    return propose(date, {}, `Good, ${join(r.veg)} at home. `);
  },
  finished(r) {
    store.set({ ...S(), veg: S().veg.filter((v) => !r.veg.includes(v.name)) });
    return reply(cap(join(r.veg)), ['Marked as finished.'], { listenNext: false, buttons: [DONE, UNDO] });
  },
  unknownVeg: (r) => reply(`${cap(r.name)}?`, [`What do you make with ${r.name}?`], { pending: { type: 'veg', name: r.name } }),
  newDish: (r, { date }) => startAdd({ name: cap(r.name), date }),
  away(r, { now, date, proposal: p }) {
    // "We ate out" is about today; "eating out" may answer the suggestion on screen.
    const answers = p && !r.past, on = r.day ? addDays(now, r.day) : answers ? date : now;
    const meal = r.meal ?? (answers ? (p.breakfast ? 'breakfast' : 'lunch') : null);
    return meal ? savedAway(on, meal, r.how) : askMeal([], on, r.how);
  },
  leftovers(r, { now }) {
    save(logMeal(S(), now, [], true));
    const b = aheadFor(S(), addDays(now, 1));
    return reply('Leftovers today', ['Saved. Those dishes stay due.', ...(b ? [`The cook could make ${low(b.name)} for tomorrow's breakfast.`] : [])], { listenNext: false, buttons: [DONE, UNDO] });
  },
  last(r, { now }) {
    const d = dish(r.dishes[0]), last = lastMade(S(), d.id, addDays(now, 1));
    return reply(d.name, [last ? `Last made ${last === now ? 'today' : ago(daysBetween(last, now))}, on ${nice(last)}.` : 'Not saved in the app yet.'], { buttons: [['Make it', `make ${d.name}`]] });
  },
  cook(r, { now }) {
    const s = S(), x = suggest(s, now), ds = lunchDone(s, now) ? dishesOn(s, now) : [x.main, x.sabji].filter(Boolean), b = aheadFor(s, addDays(now, 1)), soak = soakTonight(s, now);
    const lunch = awayOn(s, now, 'lunch') ? 'Today: no lunch to make.' : s.days[now]?.leftovers ? 'Today: leftovers, no lunch to make.' : ds.length ? `Today: ${names(ds)}.` : 'Today: nothing planned.';
    return reply('For the cook', [lunch, ...(b ? [`Tomorrow's breakfast, if there is time: ${low(b.name)}.`] : []), ...(soak ? [`Soak tonight: ${low(soak.name)}.`] : [])], { listenNext: false, buttons: [DONE] });
  },
  undo: () => (store.undo() ? reply('Undone', ['Your last change was taken back.'], { listenNext: false, buttons: [DONE] }) : reply('Nothing to undo', [], { listenNext: false })),
  stop: () => home(),
  unknown: (r, { proposal, buttons }) => reply("I didn't get that", ['Say a dish, "something else", or "different sabji".'], { proposal, buttons }),
};

// `heard` is what the phone may have heard, best guess first. Buttons send their own words.
export function answer(heard) {
  update({ said: heard[0] });
  const t = talk.get();
  if (t.add) return addAnswer(heard);
  if (/^add (a |another |new )*dish$/i.test(heard[0].trim())) return startAdd();
  if (heard[0] === 'dishes') { quiet(); return go('dishes'); }
  const now = today(), date = t.proposal?.date ?? focusDay(S(), now), r = understand(heard, S().dishes);
  if (t.pending) { const settled = answerPending(t.pending, r, heard, date); if (settled !== undefined) return settled; }
  return (requests[r.type] ?? requests.unknown)(r, { now, date, proposal: t.proposal, buttons: t.buttons });
}
