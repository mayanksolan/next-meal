// Suggesting a lunch or a breakfast.
import { breakfast, daysBetween, lastMade, suggest } from '../../logic/rules.js';
import { today, when } from '../../logic/dates.js';
import { low, nameOf, names } from '../../logic/words.js';
import { tr } from '../../logic/lang.js';
import {
  awayText,
  eatenAt,
  lastText,
  lunchText,
  neverText,
  whyText,
} from '../../logic/household.js';
import { S, reply } from './core.js';
import { done, choices, soakFirst } from './wording.js';
import {} from './saving.js';

export function propose(date, { silent, ...options } = {}, intro = '') {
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
export function showLunch(date) {
  return reply(
    lunchText(S(), date),
    [
      tr(`Saved for ${when(date)}.`, `${when(date)} के लिए दर्ज है।`),
      tr('If it was something else, say its name.', 'कुछ और था तो उसका नाम बोलिए।'),
    ],
    { silent: true, buttons: [done()] },
  );
}
export function offerBreakfast(date) {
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
