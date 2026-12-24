// Small helpers for putting dish names into sentences.
export const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const low = (t) => t[0].toLowerCase() + t.slice(1);
export const join = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const names = (dishes) => join(dishes.map((d, i) => (i ? low(d.name) : d.name)));
