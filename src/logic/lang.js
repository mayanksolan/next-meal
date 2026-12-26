// The language this phone speaks and shows. Every text sits next to its Hindi: tr('Save', 'सेव करें').
// Hinglish is that same Hindi shown in English letters. What is said aloud stays in Hindi script,
// because a phone reads Hindi badly from English letters.
import { inLetters } from './hinglish.js';

let lang = 'en',
  aloud = 0;
export const setWords = (l) => {
  lang = ['hi', 'mix'].includes(l) ? l : 'en';
};
export const hindi = () => lang === 'hi' || (lang === 'mix' && aloud > 0);
const start = (t) => t.replace(/^[a-z]/, (c) => c.toUpperCase());
export function tr(en, hi) {
  if (lang === 'en') return en;
  if (hindi()) return hi;
  if (Array.isArray(hi)) return hi.map((h, i) => tr(en[i], h));
  return /^[A-Z]/.test(en) ? start(inLetters(hi)) : inLetters(hi);
}
// For the conversation, which is said as well as shown: its texts are made in Hindi script, and the
// screen passes them through `show`.
export const inScript =
  (f) =>
  (...args) => {
    aloud++;
    try {
      return f(...args);
    } finally {
      aloud--;
    }
  };
export const show = (text) =>
  lang === 'mix' && /[\u0900-\u097f]/.test(text) ? start(inLetters(text)) : text;
