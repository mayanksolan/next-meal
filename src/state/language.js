// The language chosen on this phone: 'en', 'hi', 'mix' (Hinglish), or null until someone has chosen.
import { setWords } from '../logic/lang.js';
import { tiny } from './tiny.js';

const KEY = 'next-meal-language',
  known = (l) => (['en', 'hi', 'mix'].includes(l) ? l : null);
export const language = tiny(null);
function show(l) {
  setWords(l);
  if (globalThis.document) document.documentElement.lang = l === 'mix' ? 'hi-Latn' : (l ?? 'en');
  language.set(l);
}
export function loadLanguage() {
  let l = null;
  try {
    l = localStorage.getItem(KEY);
  } catch {
    /* asked again */
  }
  show(known(l));
}
export function chooseLanguage(l) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* asked again next time */
  }
  show(known(l));
}
