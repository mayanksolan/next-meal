// Adding a dish, one question at a time.
import { save } from '../save.js';
import { go } from '../route.js';
import {
  readAlone,
  readName,
  readKind,
  readOften,
  readYesNo,
  sameName,
  withDish,
} from '../../logic/adddish.js';
import { today } from '../../logic/dates.js';
import { low, nameOf } from '../../logic/words.js';
import { tr } from '../../logic/lang.js';
import { kinds } from '../../logic/household.js';
import { S, talk, update, quiet, ensureOpen, reply } from './core.js';
import { done, undoIt, addAnother, often, sorry } from './wording.js';
import { propose } from './suggesting.js';
import { make } from './saving.js';

const know = (more) => update({ add: { ...talk.get().add, ...more } });

export function startAdd(known = {}) {
  ensureOpen();
  update({ add: { veg: [], ...known } });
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
export function addAnswer(heard) {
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
