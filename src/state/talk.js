// The conversation: what the app says, what it is waiting for, and what an answer does.
// It has no screen code. The Talk screen draws the value of `talk`.
import * as store from './store.js';
import { tiny } from './tiny.js';
import { save } from './save.js';
import { go, route } from './route.js';
import { browserName, canListen, hush, listenWell, speak } from './voice.js';
import {
  addDays,
  breakfast,
  byId,
  daysBetween,
  dishesOn,
  isMain,
  lastMade,
  logMeal,
  lunchDone,
  awayOn,
  setAway,
  suggest,
} from '../logic/rules.js';
import { newBreakfast, readMeal, understand } from '../logic/understand.js';
import {
  readAlone,
  readName,
  readKind,
  readOften,
  readYesNo,
  sameName,
  withDish,
} from '../logic/adddish.js';
import { ago, nice, today, when } from '../logic/dates.js';
import { cap, join, low, nameOf, names, vegOf } from '../logic/words.js';
import { roman } from '../logic/hindi.js';
import { hindi, inScript, tr } from '../logic/lang.js';
import {
  aheadFor,
  awayText,
  breakfastDate,
  commit,
  eatenAt,
  howText,
  ideaDate,
  kinds,
  lastText,
  lunchDate,
  lunchText,
  mealText,
  neverText,
  skip,
  skipBreakfast,
  soakNext,
  whyText,
} from '../logic/household.js';

const S = store.get,
  dish = (id) => byId(S(), id),
  dishes = (ids) => ids.map(dish);
const EMPTY = {
  said: '',
  title: '',
  lines: [],
  buttons: [],
  status: 'speaking',
  proposal: null,
  pending: null,
  add: null,
  problem: '',
  hearing: '',
};

export const talk = tiny(null);
const update = (change) => talk.set({ ...talk.get(), ...change });

// Each new line or answer takes the next turn, so a late reply from an old turn is ignored.
let turn = 0,
  micBlocked = false;
const quiet = () => {
  turn++;
  hush();
};

// ---- Opening and closing ----
const micWorks = () => canListen && !micBlocked;
export const start = inScript(() => {
  micBlocked = false;
  talk.set(EMPTY);
  go('talk');
  // The suggestion is there to read. Whoever tapped the mic wants to speak, so listen at once.
  const date = lunchDate(S());
  if (date === today() && lunchDone(S(), date)) showLunch(date);
  else propose(date, { silent: true });
});
export function leave() {
  quiet();
}
export function pause() {
  quiet();
  if (talk.get() && canListen) update({ status: 'idle' });
}
export function home() {
  quiet();
  go('today');
}
// Hands over what is known about a new dish, for typing the rest.
export function stopToType() {
  const known = talk.get()?.add ?? {};
  quiet();
  go('dishes');
  return known;
}

// ---- Speaking and listening ----
const done = () => [tr('Done', 'ठीक है'), 'stop'],
  undoIt = () => [tr('Undo', 'वापस लें'), 'undo'],
  makeThis = () => [tr('Yes, make this', 'हाँ, यही'), 'yes'],
  another = (words) => [tr('Another one', 'कुछ और'), words];
const choices = () => [makeThis(), another('something else')],
  addAnother = () => [tr('Add another', 'एक और जोड़ें'), 'add another dish'];
const forDay = (date) => tr(`for ${when(date)}`, `${when(date)} के लिए`);
const soakFirst = (d) =>
  tr(`${d.name} needs soaking the night before.`, `${nameOf(d)} को एक रात पहले भिगोना होता है।`);
const soakNow = (d) =>
  tr(`Soak ${low(d.name)} tonight for tomorrow.`, `कल के लिए आज रात ${nameOf(d)} भिगो दें।`);

async function reply(
  title,
  lines,
  { buttons = [], spoken, proposal = null, pending = null, listenNext = true, silent = false } = {},
) {
  const id = ++turn;
  hush();
  update({ title, lines, buttons, proposal, pending, status: canListen ? 'speaking' : 'none' });
  if (!silent) await speak(spoken ?? [title, ...lines].join(tr('. ', '। ')));
  if (id !== turn) return;
  if (listenNext && micWorks()) return hear();
  if (canListen) update({ status: 'idle' });
}
const BLOCKED = ['not-allowed', 'service-not-allowed', 'audio-capture', 'no-start'];
const PROBLEMS = {
  'no-speech': () =>
    tr(
      'I did not hear anything. Tap the mic and try again.',
      'कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।',
    ),
  'no-start': () =>
    tr(
      `The microphone works, but ${browserName()} did not start listening. Type below, or tap the mic on your keyboard.`,
      `माइक ठीक है, पर ${browserName()} ने सुनना शुरू नहीं किया। नीचे लिखिए, या कीबोर्ड का माइक दबाइए।`,
    ),
  'not-allowed': () =>
    tr(
      'The microphone is turned off for this site. Allow it in the browser settings, or use the buttons.',
      'इस साइट के लिए माइक बंद है। ब्राउज़र की सेटिंग में माइक चालू करें, या बटन दबाएं।',
    ),
  'service-not-allowed': () =>
    tr(
      'This browser does not allow listening. Try Chrome, or use the buttons.',
      'यह ब्राउज़र सुन नहीं सकता। Chrome में खोलें, या बटन दबाएं।',
    ),
  network: () =>
    tr(
      'Listening needs the internet. The buttons still work.',
      'सुनने के लिए इंटरनेट चाहिए। बटन फिर भी चलेंगे।',
    ),
  aborted: () =>
    tr(
      'The phone stopped listening. A call or another app may be using the microphone.',
      'फ़ोन ने सुनना बंद कर दिया। शायद कोई कॉल या दूसरा ऐप माइक इस्तेमाल कर रहा है।',
    ),
  'audio-capture': () =>
    tr('No microphone was found. The buttons still work.', 'माइक नहीं मिला। बटन फिर भी चलेंगे।'),
};
export async function hear() {
  if (!canListen) return;
  const id = ++turn,
    tell = ({ on, words }) => {
      if (id === turn) update(on ? { status: 'listening' } : { hearing: words });
    };
  update({ status: 'starting', problem: '', hearing: '' });
  const r = await listenWell(tell, () => id === turn && route() === 'talk');
  if (id !== turn || route() !== 'talk') return;
  if (r.heard) return answer(r.heard);
  const problem =
    PROBLEMS[r.error]?.() ??
    tr(
      `Listening stopped (${r.error}). Tap the mic to try again.`,
      `सुनना रुक गया (${r.error})। माइक फिर दबाइए।`,
    );
  micBlocked = BLOCKED.includes(r.error);
  update({ status: 'idle', problem });
}

// ---- Suggesting ----
function propose(date, { silent, ...options } = {}, intro = '') {
  const x = suggest(S(), date, options),
    ds = [x.main, x.sabji].filter(Boolean);
  if (!ds.length)
    return reply(
      tr('Free day', 'छुट्टी का दिन'),
      [
        tr(
          'Nothing is planned. Say any dish to save it.',
          'कुछ तय नहीं है। कोई भी डिश बोलिए, दर्ज हो जाएगी।',
        ),
      ],
      { silent },
    );
  const lines = ds.map((d) => `${nameOf(d)}: ${low(whyText(x.why[d.id]))}${tr('.', '।')}`);
  // Only what is worth hearing is read out: nobody can answer while the phone is speaking.
  const aloud = lines.filter((_, i) => x.why[ds[i].id].last || x.why[ds[i].id].veg);
  if (date === today() && x.main?.soak) for (const l of [lines, aloud]) l.push(soakFirst(x.main));
  return reply(`${names(ds)}?`, lines, {
    spoken: tr(
      `${intro}For ${when(date)}: ${names(ds)}. ${aloud.join(' ')} Shall we make this?`,
      `${intro}${when(date)} के लिए ${names(ds)}। ${aloud.join(' ')} यह बनाएं?`,
    ),
    silent,
    proposal: { date, ids: ds.map((d) => d.id) },
    buttons: choices(),
  });
}
// Lunch is saved already. Nothing is proposed, so the next words are about today.
function showLunch(date) {
  return reply(
    lunchText(S(), date),
    [
      tr(`Saved for ${when(date)}.`, `${when(date)} के लिए दर्ज है।`),
      tr('If it was something else, say its name.', 'कुछ और था तो उसका नाम बोलिए।'),
    ],
    { silent: true, buttons: [done()] },
  );
}
function offerBreakfast(date) {
  const gone = awayText(S(), date, 'breakfast');
  if (gone)
    return reply(
      gone,
      [
        tr(
          `For breakfast ${when(date)}. Say a dish if you want to cook instead.`,
          `${when(date)} के नाश्ते में। घर पर बनाना हो तो डिश बोलिए।`,
        ),
      ],
      { buttons: [done()] },
    );
  const had = eatenAt(S(), date, 'breakfast');
  if (had.length)
    return reply(
      names(had),
      [tr(`Saved for breakfast ${when(date)}.`, `${when(date)} के नाश्ते में दर्ज है।`)],
      { buttons: [done()] },
    );
  const b = breakfast(S(), date);
  if (!b)
    return reply(tr('No breakfasts yet', 'अभी कोई नाश्ता नहीं है'), [
      tr('Add some on the Dishes screen.', 'डिश वाली स्क्रीन पर जोड़ें।'),
    ]);
  const last = lastMade(S(), b.id, date);
  return reply(
    `${nameOf(b)}?`,
    [
      tr(`For breakfast ${when(date)}.`, `${when(date)} के नाश्ते में।`),
      (last ? lastText(daysBetween(last, date)) : neverText()) + tr('.', '।'),
      tr('If it is something else, say its name.', 'कुछ और है तो उसका नाम बोलिए।'),
    ],
    { proposal: { date, ids: [b.id], breakfast: true }, buttons: choices() },
  );
}

// ---- Saving ----
const savedFor = (date, meal) =>
  tr(
    `${date > today() ? 'Planned' : 'Saved'} for ${when(date)}${meal ? `, ${meal}` : ''}.`,
    `${when(date)}${meal ? ` ${mealText(meal, true)}` : ''} के लिए ${date > today() ? 'तय हो गया' : 'दर्ज हो गया'}।`,
  );
function saved(date, ids, meal, s = S()) {
  save(commit(s, date, ids, meal));
  const soak = soakNext(S()),
    lines = [savedFor(date, meal)];
  if (soak && date === today()) lines.push(soakNow(soak));
  return reply(names(dishes(ids)), lines, { buttons: [done(), undoIt()], listenNext: false });
}
function savedAway(date, meal, how) {
  save(setAway(S(), date, meal, how));
  const lunch = meal === 'lunch',
    soak = date === today() && lunch ? soakNext(S()) : null;
  const lines = [savedFor(date, meal)];
  if (lunch) lines.push(tr('Dishes that were due stay due.', 'जिन डिश की बारी थी, वे बाद में आएंगी।'));
  if (soak) lines.push(soakNow(soak));
  return reply(howText(how), lines, { buttons: [done(), undoIt()], listenNext: false });
}
function askMeal(ids, date, how) {
  return reply(
    how ? howText(how) : names(dishes(ids)),
    [
      tr(
        `Is that for breakfast, lunch or dinner ${when(date)}?`,
        `${when(date)} यह नाश्ते के लिए है, दोपहर के लिए या रात के लिए?`,
      ),
    ],
    {
      pending: { type: 'meal', ids, date, how },
      buttons: [
        [tr('Breakfast', 'नाश्ता'), 'breakfast'],
        [tr('Lunch', 'दोपहर'), 'lunch'],
        [tr('Dinner', 'रात'), 'dinner'],
      ],
    },
  );
}
// Someone named a dish. Save it, or first settle the meal, the soaking or what goes with it.
function make(ids, date, day = 0, meal = undefined, doing = false) {
  if (meal === 'breakfast' || meal === 'dinner') return saved(date, ids, meal);
  const ds = dishes(ids);
  if (ds.every((d) => d.role === 'breakfast')) {
    if (meal === 'lunch') return saved(date, ids, 'lunch');
    return ds.some((d) => d.alsoLunch) ? askMeal(ids, date) : saved(date, ids, 'breakfast');
  }
  const x = suggest(S(), date),
    main = ds.find(isMain),
    sabji = ds.find((d) => d.role === 'sabji'),
    whole = main?.role === 'full';
  if (date === today() && !lunchDone(S(), date) && main?.soak && day === 0 && !doing) {
    const full = sabji || whole ? ids : [...ids, x.sabji?.id].filter(Boolean);
    return reply(
      tr(`Is ${low(main.name)} soaked?`, `${nameOf(main)} भीगा हुआ है?`),
      [
        tr('It needs soaking the night before.', 'इसे एक रात पहले भिगोना होता है।'),
        tr('If not, I can plan it for tomorrow.', 'नहीं, तो इसे कल के लिए रख सकते हैं।'),
      ],
      {
        pending: { type: 'soak', ids: full },
        buttons: [
          [tr('Yes, soaked', 'हाँ, भीगा है'), 'yes'],
          [tr('Make it tomorrow', 'कल बनाएंगे'), 'no'],
        ],
      },
    );
  }
  if (date < today() || (main && sabji) || whole || (!main && !sabji) || lunchDone(S(), date))
    return saved(date, ids);
  const partner = main ? x.sabji : x.main?.role === 'full' ? null : x.main;
  if (!partner) return saved(date, ids);
  const both = [...ids, partner.id];
  return reply(
    `${names(dishes(both))}?`,
    [tr(`I kept ${low(partner.name)} with it.`, `साथ में ${nameOf(partner)} रखा है।`)],
    {
      proposal: { date, ids: both },
      buttons: [makeThis(), another(main ? 'different sabji' : 'different dal')],
    },
  );
}

// Someone named a dish that is on the list together with one that is not.
function makeWithNew(r, date, meal) {
  const ds = dishes(r.dishes),
    name = cap(r.more[0]),
    main = ds.find(isMain),
    soak = !r.doing && date === today() && main?.soak;
  const role = /\b(dal|daal)\b/i.test(name)
    ? 'dal'
    : ds.every((d) => d.role === 'breakfast')
      ? 'breakfast'
      : ds.some((d) => d.role === 'sabji')
        ? 'dal'
        : 'sabji';
  return reply(
    `${names([...ds, { name }])}?`,
    [
      tr(
        `${name} is new. I'll add it as a ${role}.`,
        `${nameOf({ name })} नई डिश है। इसे ${kinds()[role]} में जोड़ेंगे।`,
      ),
      ...(soak ? [soakFirst(main)] : []),
    ],
    {
      pending: { type: 'both', request: r, name, role, date, meal },
      buttons: [
        [tr('Yes, save both', 'हाँ, दोनों'), 'yes'],
        [tr(`Only ${low(ds[0].name)}`, `सिर्फ़ ${nameOf(ds[0])}`), 'no'],
      ],
    },
  );
}

// A breakfast that is not on the list yet: one question adds it and saves the meal.
function askNewBreakfast(name, date, meal) {
  name = cap(name);
  const lunchToo = /para(n)?tha/i.test(name),
    at = meal ?? (lunchToo ? undefined : 'breakfast');
  return reply(
    `${nameOf({ name })}?`,
    [
      tr(
        `It is not on your list yet. Add it to your breakfasts${at ? ` and save it for ${at === 'breakfast' ? '' : `${at} `}${when(date)}` : ''}?`,
        `यह अभी आपकी सूची में नहीं है। इसे नाश्ते में जोड़ें${at ? ` और ${when(date)}${at === 'breakfast' ? '' : ` ${mealText(at, true)}`} के लिए दर्ज करें` : ''}?`,
      ),
    ],
    {
      pending: {
        type: 'new',
        date,
        meal: at,
        dish: { name, role: 'breakfast', every: 14, ...(lunchToo && { alsoLunch: true }) },
      },
      buttons: [
        [tr('Yes, add it', 'हाँ, जोड़ें'), 'yes'],
        [tr('No', 'नहीं'), 'no'],
      ],
    },
  );
}

// ---- Adding a dish, one question at a time ----
const often = (n) =>
  ({
    7: tr('every week', 'हर हफ़्ते'),
    14: tr('every 2 weeks', 'दो हफ़्ते में एक बार'),
    21: tr('every 3 weeks', 'तीन हफ़्ते में एक बार'),
    35: tr('about once a month', 'महीने में एक बार'),
  })[n];
const sorry = () => tr("Sorry, I didn't get that. ", 'माफ़ कीजिए, समझ नहीं आया। ');
const know = (more) => update({ add: { ...talk.get().add, ...more } });

function startAdd(known = {}) {
  if (!talk.get()) talk.set(EMPTY);
  update({ add: { veg: [], ...known } });
  if (route() !== 'talk') go('talk');
  return askNext();
}
function askNext(first = '') {
  const a = talk.get().add,
    ask = (title, q, buttons = []) =>
      reply(title, [first + q], {
        buttons,
        spoken: `${first}${a.name && !first ? title + tr('. ', '। ') : ''}${q}`,
      }),
    title = a.name && nameOf(a);
  if (!a.name) return ask(tr('New dish', 'नई डिश'), tr('What is it called?', 'इसका नाम क्या है?'));
  if (!a.role)
    return ask(
      title,
      tr(
        'Is it a dal, a sabji, a full lunch, a breakfast or a sweet?',
        'यह दाल है, सब्ज़ी है, पूरा खाना है, नाश्ता है या मीठा है?',
      ),
      Object.entries(kinds()).map(([k, label]) => [label, k === 'full' ? 'full lunch' : k]),
    );
  if (a.alone === undefined && a.role !== 'full' && a.role !== 'sweet') {
    if (a.role === 'breakfast')
      return ask(
        title,
        tr(
          'Is it also a full meal for lunch or dinner, like aloo paratha?',
          'क्या यह आलू पराठे की तरह दोपहर या रात का पूरा खाना भी है?',
        ),
        [
          [tr('Yes', 'हाँ'), 'yes'],
          [tr('Only breakfast', 'सिर्फ़ नाश्ता'), 'no'],
        ],
      );
    const dal = a.role === 'dal';
    return ask(
      title,
      tr(
        `Is it a full meal on its own, or do you eat it with a ${dal ? 'sabji' : 'dal'}?`,
        `क्या यह अपने आप में पूरा खाना है, या ${dal ? 'सब्ज़ी' : 'दाल'} के साथ खाते हैं?`,
      ),
      [
        [tr('On its own', 'पूरा खाना'), 'on its own'],
        [tr(`With a ${dal ? 'sabji' : 'dal'}`, `${dal ? 'सब्ज़ी' : 'दाल'} के साथ`), 'no'],
      ],
    );
  }
  if (!a.every)
    return ask(
      title,
      a.role === 'dal'
        ? tr(
            'How often do you make it? Or is it only for Saturdays?',
            'इसे कितने दिन में बनाते हैं? या सिर्फ़ शनिवार को?',
          )
        : tr('How often do you make it?', 'इसे कितने दिन में बनाते हैं?'),
      [
        [tr('Every week', 'हर हफ़्ते'), 'every week'],
        [tr('Every 2 weeks', 'दो हफ़्ते में'), 'every 2 weeks'],
        [tr('Once a month', 'महीने में एक बार'), 'once a month'],
        a.role === 'dal'
          ? [tr('Only Saturdays', 'सिर्फ़ शनिवार'), 'only Saturdays']
          : [tr('Only in winter', 'सिर्फ़ सर्दियों में'), 'only in winter'],
      ],
    );
  if (a.role === 'dal' && a.soak === undefined)
    return ask(title, tr('Does it need soaking overnight?', 'क्या इसे रात भर भिगोना होता है?'), [
      [tr('Yes', 'हाँ'), 'yes'],
      [tr('No', 'नहीं'), 'no'],
    ]);
  const about = [
    kinds()[a.role],
    a.role === 'breakfast' && a.alone && tr('also lunch or dinner', 'दोपहर या रात में भी'),
    a.saturday ? tr('only on Saturdays', 'सिर्फ़ शनिवार को') : often(a.every),
    a.winter && tr('only in winter', 'सिर्फ़ सर्दियों में'),
    a.soak && tr('soak overnight', 'रात भर भिगोना है'),
  ]
    .filter(Boolean)
    .join(', ');
  return reply(tr(`Add ${low(a.name)}?`, `${title} जोड़ें?`), [`${first}${about}${tr('.', '।')}`], {
    buttons: [
      [tr('Yes, add it', 'हाँ, जोड़ें'), 'yes'],
      [tr('No', 'नहीं'), 'no'],
    ],
  });
}
function addAnswer(heard) {
  const a = talk.get().add,
    first = (read) => {
      for (const h of heard) {
        const v = read(h);
        if (v !== null) return v;
      }
      return null;
    };
  if (/^\s*(cancel|stop)\b/i.test(heard[0])) {
    update({ add: null });
    if (a.date) return propose(a.date);
    quiet();
    return go('dishes');
  }
  if (/change (the )?name|wrong name/i.test(heard[0])) {
    know({ name: '' });
    return askNext();
  }
  if (!a.name) {
    const got = readName(heard[0]);
    if (!got.name) return askNext(sorry());
    const same = sameName(got.name, S().dishes);
    if (same && !same.hidden) {
      update({ add: null });
      return reply(
        nameOf(same),
        [tr('That dish is already on your list.', 'यह डिश पहले से आपकी सूची में है।')],
        { listenNext: false, buttons: [done(), addAnother()] },
      );
    }
    know(got);
    return askNext();
  }
  if (!a.role) {
    const role = first(readKind);
    if (!role) return askNext(sorry());
    know({ role, ...first(readOften) });
  } else if (a.alone === undefined && a.role !== 'full' && a.role !== 'sweet') {
    const alone = first(readAlone);
    if (alone === null) return askNext(sorry());
    // A dal or sabji that is a meal by itself is a full lunch.
    know({ alone, ...(alone && a.role !== 'breakfast' && { role: 'full' }) });
  } else if (!a.every) {
    const rhythm = first(readOften);
    if (!rhythm) return askNext(sorry());
    know(rhythm);
  } else if (a.role === 'dal' && a.soak === undefined) {
    const soak = first(readYesNo);
    if (soak === null) return askNext(sorry());
    know({ soak });
  } else {
    const yes = first(readYesNo),
      role = first(readKind),
      rhythm = first(readOften);
    if (role || rhythm)
      know({
        ...(role && { role, alone: undefined }),
        ...(rhythm && { saturday: false, winter: false, ...rhythm }),
      });
    else if (yes === null) return askNext(sorry());
    else
      return yes
        ? finishAdd()
        : reply(tr(`${a.name}: what should change?`, `${nameOf(a)}: क्या बदलना है?`), [
            tr(
              'Say the new kind or how often. You can also change the name, or cancel.',
              'बताइए यह क्या है या कितने दिन में बनती है। नाम भी बदल सकते हैं, या रद्द कर सकते हैं।',
            ),
          ]);
  }
  if (talk.get().add.role !== 'dal') know({ saturday: false, soak: undefined });
  return askNext();
}
function finishAdd() {
  const { date, veg, alone, ...known } = talk.get().add,
    a = { ...known, ...(known.role === 'breakfast' && alone && { alsoLunch: true }) },
    [s, id] = withDish(S(), a, veg);
  update({ add: null });
  save({ ...s, veg: [...s.veg, ...veg.map((name) => ({ name, date: today() }))] });
  if (date) return make([id], date);
  return reply(nameOf(a), [tr('Added to your dishes.', 'आपकी डिश में जुड़ गई।')], {
    listenNext: false,
    buttons: [[tr('Done', 'ठीक है'), 'dishes'], addAnother(), undoIt()],
  });
}

// ---- Answers to a question the app has just asked. Returns undefined to treat it as a new request. ----
function answerPending(p, r, heard, date) {
  const now = today();
  if (
    p.type === 'soak' &&
    r.type === 'make' &&
    r.dishes.every((id) => p.ids.includes(id)) &&
    readYesNo(heard[0])
  )
    return saved(now, p.ids);
  if (p.type === 'soak' && ['yes', 'other', 'reject'].includes(r.type))
    return saved(r.type === 'yes' ? now : addDays(now, 1), p.ids);
  if (p.type === 'new' && r.type === 'yes') {
    const [s, id] = withDish(S(), p.dish);
    if (p.meal) return saved(p.date, [id], p.meal, s);
    save(s);
    return askMeal([id], p.date);
  }
  if (p.type === 'new' && ['other', 'reject'].includes(r.type))
    return reply(tr('Not added', 'नहीं जोड़ा'), [
      tr('What was it? Say the dish again.', 'क्या था? डिश फिर से बोलिए।'),
    ]);
  if (p.type === 'both' && r.type === 'yes') {
    const [s, id] = withDish(S(), { name: p.name, role: p.role, every: 14 });
    return saved(p.date, [...p.request.dishes, id], p.meal, s);
  }
  if (p.type === 'both' && ['other', 'reject'].includes(r.type))
    return make(p.request.dishes, p.date, p.request.day, p.meal, true);
  if (p.type === 'veg' && !['stop', 'undo', 'other', 'away'].includes(r.type)) {
    if (r.type !== 'make')
      return startAdd({
        name: readName((r.name ?? heard[0]).replace(/^(we (usually )?make|just) /i, '')).name,
        role: 'sabji',
        veg: [p.name],
        date,
      });
    const s = S();
    store.set({
      ...s,
      dishes: s.dishes.map((d) =>
        r.dishes.includes(d.id) ? { ...d, veg: [...d.veg, p.name] } : d,
      ),
      veg: [...s.veg, { name: p.name, date: now }],
    });
    return propose(date);
  }
  if (p.type === 'meal' && !['stop', 'undo'].includes(r.type)) {
    const meal = heard.map(readMeal).find(Boolean);
    if (meal) return p.how ? savedAway(p.date, meal, p.how) : saved(p.date, p.ids, meal);
    if (['unknown', 'yes', 'other'].includes(r.type)) return askMeal(p.ids, p.date, p.how);
  }
  return undefined;
}

// The day a named breakfast is for: the day said, the breakfast on screen, else the next one.
const morning = (r, now, p) =>
  r.day ? addDays(now, r.day) : r.now || r.doing ? now : p?.breakfast ? p.date : breakfastDate();

// ---- Requests, by the type `understand` gives them ----
// Each gets the request, and `at`: today, the day being talked about, and what was proposed.
const requests = {
  yes: (r, { date, proposal: p }) =>
    p ? saved(p.date, p.ids, p.breakfast ? 'breakfast' : 'lunch') : propose(date),
  make(r, { now, date, proposal: p }) {
    // "We are making" and "we made" are about today, whichever day is on screen.
    const early =
      r.meal === 'breakfast' ||
      (!r.meal && dishes(r.dishes).every((d) => d.role === 'breakfast' && !d.alsoLunch));
    const on = early
        ? morning(r, now, p)
        : r.day
          ? addDays(now, r.day)
          : p && !r.doing && !r.now
            ? date
            : now,
      meal = r.meal ?? (p?.breakfast && on === date ? 'breakfast' : undefined);
    return r.more ? makeWithNew(r, on, meal) : make(r.dishes, on, r.day, meal, r.doing);
  },
  other(r, { date, proposal: p }) {
    if (p?.breakfast) {
      store.set(skipBreakfast(S(), date, p.ids[0]));
      return offerBreakfast(date);
    }
    const x = suggest(S(), date),
      ids = [x.main, x.sabji]
        .filter((d) => d && (!r.role || (r.role === 'sabji') === (d.role === 'sabji')))
        .map((d) => d.id);
    // A full lunch has no sabji to change, so change the lunch itself.
    if (!ids.length && x.main) ids.push(x.main.id);
    store.set(skip(S(), date, [...ids, ...(r.role ? [] : (p?.ids ?? []))]));
    return propose(date);
  },
  reject(r, { date }) {
    store.set(skip(S(), date, r.dishes));
    return propose(date);
  },
  quick: (r, { date }) => propose(date, { quick: true }),
  due: (r, { date }) => propose(date),
  breakfast: (r, { now }) =>
    offerBreakfast(r.day ? addDays(now, r.day) : r.now ? now : breakfastDate()),
  newBreakfast: (r, { now, proposal: p }) => askNewBreakfast(r.name, morning(r, now, p), r.meal),
  bought(r, { now, date }) {
    store.set({
      ...S(),
      veg: [
        ...S().veg.filter((v) => !r.veg.includes(v.name)),
        ...r.veg.map((name) => ({ name, date: now })),
      ],
    });
    return propose(
      date,
      {},
      tr(`Good, ${join(r.veg)} at home. `, `अच्छा, ${join(r.veg.map(vegOf))} घर में है। `),
    );
  },
  finished(r) {
    store.set({ ...S(), veg: S().veg.filter((v) => !r.veg.includes(v.name)) });
    return reply(
      cap(join(r.veg.map(vegOf))),
      [tr('Marked as finished.', 'खत्म हो गया, लिख लिया।')],
      { listenNext: false, buttons: [done(), undoIt()] },
    );
  },
  unknownVeg: (r) =>
    reply(
      `${cap(vegOf(r.name))}?`,
      [tr(`What do you make with ${r.name}?`, `${vegOf(r.name)} से क्या बनाते हैं?`)],
      { pending: { type: 'veg', name: r.name } },
    ),
  newDish: (r, { date, proposal: p }) =>
    p?.breakfast ? askNewBreakfast(r.name, date) : startAdd({ name: cap(r.name), date }),
  away(r, { now, date, proposal: p }) {
    // "We ate out" is about today; "eating out" may answer the suggestion on screen.
    const answers = p && !r.past,
      on = r.day ? addDays(now, r.day) : answers ? date : now;
    const meal = r.meal ?? (answers ? (p.breakfast ? 'breakfast' : 'lunch') : null);
    return meal ? savedAway(on, meal, r.how) : askMeal([], on, r.how);
  },
  leftovers(r, { now }) {
    save(logMeal(S(), now, [], true));
    const b = aheadFor(S(), addDays(now, 1));
    return reply(
      tr('Leftovers today', 'आज बचा हुआ खाना'),
      [
        tr('Saved. Those dishes stay due.', 'दर्ज हो गया। बाकी डिश की बारी बनी रहेगी।'),
        ...(b
          ? [
              tr(
                `The cook could make ${low(b.name)} for tomorrow's breakfast.`,
                `कुक कल के नाश्ते के लिए ${nameOf(b)} बना सकते हैं।`,
              ),
            ]
          : []),
      ],
      { listenNext: false, buttons: [done(), undoIt()] },
    );
  },
  last(r, { now }) {
    const d = dish(r.dishes[0]),
      last = lastMade(S(), d.id, addDays(now, 1));
    return reply(
      nameOf(d),
      [
        last
          ? tr(
              `Last made ${last === now ? 'today' : ago(daysBetween(last, now))}, on ${nice(last)}.`,
              `पिछली बार ${last === now ? 'आज' : ago(daysBetween(last, now))}, ${nice(last)} को।`,
            )
          : neverText() + tr('.', '।'),
      ],
      { buttons: [[tr('Make it', 'यह बनाएं'), `make ${d.name}`]] },
    );
  },
  cook(r, { now }) {
    const s = S(),
      x = suggest(s, now),
      ds = lunchDone(s, now) ? dishesOn(s, now) : [x.main, x.sabji].filter(Boolean),
      b = aheadFor(s, addDays(now, 1)),
      soak = soakNext(s);
    const lunch = awayOn(s, now, 'lunch')
      ? tr('Today: no lunch to make.', 'आज दोपहर का खाना नहीं बनाना है।')
      : s.days[now]?.leftovers
        ? tr('Today: leftovers, no lunch to make.', 'आज बचा हुआ खाना है, दोपहर का नहीं बनाना है।')
        : ds.length
          ? tr(`Today: ${names(ds)}.`, `आज: ${names(ds)}।`)
          : tr('Today: nothing planned.', 'आज कुछ तय नहीं है।');
    return reply(
      tr('For the cook', 'कुक के लिए'),
      [
        lunch,
        ...(b
          ? [
              tr(
                `Tomorrow's breakfast, if there is time: ${low(b.name)}.`,
                `समय हो तो कल का नाश्ता: ${nameOf(b)}।`,
              ),
            ]
          : []),
        ...(soak
          ? [tr(`Soak tonight: ${low(soak.name)}.`, `आज रात भिगोना है: ${nameOf(soak)}।`)]
          : []),
      ],
      { listenNext: false, buttons: [done()] },
    );
  },
  undo: () =>
    store.undo()
      ? reply(
          tr('Undone', 'वापस ले लिया'),
          [tr('Your last change was taken back.', 'आपका पिछला बदलाव हटा दिया।')],
          { listenNext: false, buttons: [done()] },
        )
      : reply(tr('Nothing to undo', 'वापस लेने को कुछ नहीं है'), [], { listenNext: false }),
  stop: () => home(),
  unknown: (r, { date, proposal, buttons, heard }) =>
    proposal?.breakfast && newBreakfast(heard[0])
      ? askNewBreakfast(newBreakfast(heard[0]), date)
      : reply(
          tr("I didn't get that", 'समझ नहीं आया'),
          [
            tr(
              'Say a dish, "something else", or "different sabji".',
              'कोई डिश बोलिए, या "कुछ और", या "दूसरी सब्ज़ी"।',
            ),
          ],
          { proposal, buttons },
        ),
};

// `heard` is what the phone may have heard, best guess first. Buttons send their own words.
// `label` is the button's own text.
export const answer = inScript((heard, label) => {
  update({ said: hindi() && label ? label : heard[0] });
  heard = heard.map(roman);
  const t = talk.get();
  if (t.add) return addAnswer(heard);
  if (/^add (a |another |new )*dish$/i.test(heard[0].trim())) return startAdd();
  if (heard[0] === 'dishes') {
    quiet();
    return go('dishes');
  }
  const now = today(),
    date = t.proposal?.date ?? ideaDate(S()),
    r = understand(heard, S().dishes);
  if (t.pending) {
    const settled = answerPending(t.pending, r, heard, date);
    if (settled !== undefined) return settled;
  }
  return (requests[r.type] ?? requests.unknown)(r, {
    now,
    date,
    proposal: t.proposal,
    buttons: t.buttons,
    heard,
  });
});
