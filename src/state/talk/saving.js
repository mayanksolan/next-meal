// Saving a meal someone named, and the questions that may come first.
import { save } from '../save.js';
import { isMain, lunchDone, setAway, suggest } from '../../logic/rules.js';
import { today, when } from '../../logic/dates.js';
import { cap, low, nameOf, names } from '../../logic/words.js';
import { tr } from '../../logic/lang.js';
import { commit, howText, kinds, mealText, soakNext } from '../../logic/household.js';
import { S, dishes, reply } from './core.js';
import { done, undoIt, makeThis, another, soakFirst, soakNow, savedFor } from './wording.js';

export function saved(date, ids, meal, s = S()) {
  save(commit(s, date, ids, meal));
  const soak = soakNext(S()),
    lines = [savedFor(date, meal)];
  if (soak && date === today()) lines.push(soakNow(soak));
  return reply(names(dishes(ids)), lines, { buttons: [done(), undoIt()], listenNext: false });
}
export function savedAway(date, meal, how) {
  save(setAway(S(), date, meal, how));
  const lunch = meal === 'lunch',
    soak = date === today() && lunch ? soakNext(S()) : null;
  const lines = [savedFor(date, meal)];
  if (lunch) lines.push(tr('Dishes that were due stay due.', 'जिन डिश की बारी थी, वे बाद में आएंगी।'));
  if (soak) lines.push(soakNow(soak));
  return reply(howText(how), lines, { buttons: [done(), undoIt()], listenNext: false });
}
export function askMeal(ids, date, how) {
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
export function make(ids, date, day = 0, meal = undefined, doing = false) {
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
export function makeWithNew(r, date, meal) {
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
export function askNewBreakfast(name, date, meal) {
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
