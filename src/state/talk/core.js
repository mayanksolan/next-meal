// What the conversation is showing, and taking turns: the app says a line, then listens for the answer.
import * as store from '../store.js';
import { tiny } from '../tiny.js';
import { go, route } from '../route.js';
import { canListen, hush, listenWell, speak } from '../voice.js';
import { byId } from '../../logic/rules.js';
import { tr } from '../../logic/lang.js';
import { problemText } from './wording.js';

export const S = store.get;
export const dish = (id) => byId(S(), id);
export const dishes = (ids) => ids.map(dish);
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
export const update = (change) => talk.set({ ...talk.get(), ...change });

// Each new line or answer takes the next turn, so a late reply from an old turn is ignored.
let turn = 0,
  micBlocked = false;
export const quiet = () => {
  turn++;
  hush();
};

const micWorks = () => canListen && !micBlocked;

// What to do with the words that were heard. index.js sets it, so this file needs no other.
let onHeard;
export const whenHeard = (f) => {
  onHeard = f;
};

export function open() {
  micBlocked = false;
  talk.set(EMPTY);
  go('talk');
}
// For a conversation that starts away from the Talk screen.
export function ensureOpen() {
  if (!talk.get()) talk.set(EMPTY);
  if (route() !== 'talk') go('talk');
}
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

export async function reply(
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
export async function hear() {
  if (!canListen) return;
  const id = ++turn,
    tell = ({ on, words }) => {
      if (id === turn) update(on ? { status: 'listening' } : { hearing: words });
    };
  update({ status: 'starting', problem: '', hearing: '' });
  const r = await listenWell(tell, () => id === turn && route() === 'talk');
  if (id !== turn || route() !== 'talk') return;
  if (r.heard) return onHeard(r.heard);
  micBlocked = BLOCKED.includes(r.error);
  update({ status: 'idle', problem: problemText(r.error) });
}
