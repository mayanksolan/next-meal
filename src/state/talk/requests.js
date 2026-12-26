// Requests, by the type `understand` gives them.
import * as store from '../store.js';
import { save } from '../save.js';
import {
  addDays,
  daysBetween,
  dishesOn,
  lastMade,
  logMeal,
  lunchDone,
  awayOn,
  suggest,
} from '../../logic/rules.js';
import { newBreakfast } from '../../logic/understand.js';
import { ago, nice } from '../../logic/dates.js';
import { cap, join, low, nameOf, names, vegOf } from '../../logic/words.js';
import { tr } from '../../logic/lang.js';
import {
  aheadFor,
  breakfastDate,
  neverText,
  skip,
  skipBreakfast,
  soakNext,
} from '../../logic/household.js';
import { S, dish, dishes, home, reply } from './core.js';
import { done, undoIt } from './wording.js';
import { propose, offerBreakfast } from './suggesting.js';
import { saved, savedAway, askMeal, make, makeWithNew, askNewBreakfast } from './saving.js';
import { startAdd } from './adding.js';

// The day a named breakfast is for: the day said, the breakfast on screen, else the next one.
const morning = (r, now, p) =>
  r.day ? addDays(now, r.day) : r.now || r.doing ? now : p?.breakfast ? p.date : breakfastDate();

// Each gets the request, and `at`: today, the day being talked about, and what was proposed.
export const requests = {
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
