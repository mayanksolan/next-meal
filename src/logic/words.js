// Small helpers for putting dish names into sentences.
import { inHindi } from './hindi.js';
import { hindi, tr } from './lang.js';

// A dish as this phone's language writes it. A name with no known Hindi stays as it was typed.
export const nameOf = (d) => (hindi() ? (d.hi ?? inHindi(d.name) ?? d.name) : d.name);
export const vegOf = (v) => (hindi() ? (inHindi(v) ?? v) : v);
export const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const low = (t) => t[0].toLowerCase() + t.slice(1);
export const join = (a) =>
  a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${tr('and', 'और')} ${a.at(-1)}`;
export const names = (dishes) => join(dishes.map((d, i) => (i ? low(nameOf(d)) : nameOf(d))));
