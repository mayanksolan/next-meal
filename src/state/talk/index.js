// The conversation: what the app says, what it is waiting for, and what an answer does.
// It has no screen code. The Talk screen draws the value of `talk`.
import { go } from '../route.js';
import { lunchDone } from '../../logic/rules.js';
import { understand } from '../../logic/understand.js';
import { today } from '../../logic/dates.js';
import { roman } from '../../logic/hindi.js';
import { hindi, inScript } from '../../logic/lang.js';
import { ideaDate, lunchDate } from '../../logic/household.js';
import { S, talk, update, quiet, whenHeard, open } from './core.js';
import { propose, showLunch } from './suggesting.js';
import { startAdd, addAnswer } from './adding.js';
import { answerPending } from './pending.js';
import { requests } from './requests.js';

export { hear, home, leave, pause, stopToType, talk } from './core.js';

export const start = inScript(() => {
  open();
  // The suggestion is there to read. Whoever tapped the mic wants to speak, so listen at once.
  const date = lunchDate(S());
  if (date === today() && lunchDone(S(), date)) showLunch(date);
  else propose(date, { silent: true });
});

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

whenHeard(answer);
