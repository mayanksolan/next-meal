// Reads the answers given while adding a dish. Pure functions.
import { sound, findVeg, namesOf } from './understand.js';
import { inHindi } from './hindi.js';
const flat = (t) =>
  ' ' +
  t
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join(' ') +
  ' ';

export function readKind(text) {
  const t = flat(text);
  if (/ (full lunch|full meal|one pot|on its own|by itself) /.test(t)) return 'full';
  if (/ (sabji|sabzi|subji|subzi|sabjee|sabzee|subzee|vegetable|sabjis) /.test(t)) return 'sabji';
  if (/ (dal|daal|dahl|dhal|doll|lentil|lentils) /.test(t)) return 'dal';
  if (/ (breakfast|nashta) /.test(t)) return 'breakfast';
  if (/ (sweet|sweets|dessert|meetha|mitha) /.test(t)) return 'sweet';
  return null;
}
export function readOften(text) {
  const t = flat(text),
    out = {};
  if (/ (saturday|saturdays|shanivar) /.test(t)) Object.assign(out, { every: 35, saturday: true });
  if (/ (winter|winters|sardi|sardiyon) /.test(t)) Object.assign(out, { every: 14, winter: true });
  if (/ (three|3) (weeks|week) /.test(t)) out.every = 21;
  else if (
    / (two|2|to|too|other|second|alternate) (weeks|week) | (biweekly|fortnight|fortnightly) | bi weekly /.test(
      t,
    )
  )
    out.every = 14;
  else if (/ (week|weekly|hafte|hafta|often) /.test(t)) out.every = 7;
  else if (/ (month|monthly|mahine|mahina|sometimes|rarely|occasionally) | kabhi kabhi /.test(t))
    out.every = 35;
  return out.every ? out : null;
}
export function readYesNo(text) {
  const t = flat(text);
  if (/ (no|nope|nahi|nahin|not|dont|doesnt) /.test(t)) return false;
  return / (yes|yeah|yep|haan|han|ha|ok|okay|sure|right|correct|add it|save|theek) /.test(t)
    ? true
    : null;
}
// Is it a meal by itself, or eaten with something?
export function readAlone(text) {
  const t = flat(text);
  if (
    / (on its own|by itself|standalone|stand alone|alone|full meal|full lunch|whole meal|one pot) /.test(
      t,
    )
  )
    return !/ (not|isnt) /.test(t);
  return / (with|goes with|side|side dish) /.test(t) ? false : readYesNo(text);
}
export function readName(text) {
  let t = flat(text).trim();
  const out = {};
  t = t.replace(
    /^(please )?(add|its called|it is called|the name is|the dish is|its|it is|lets add|new dish)\b ?/,
    '',
  );
  const m = t.match(/^(.+?) (?:its|it is|is|which is) (?:an? )?(.+)$/);
  if (m && (readKind(m[2]) || readOften(m[2]))) {
    t = m[1];
    const role = readKind(m[2]);
    if (role) out.role = role;
    Object.assign(out, readOften(m[2]));
  }
  t = t
    .replace(/^(a|an|the) /, '')
    .trim()
    .slice(0, 40);
  return t ? { name: t[0].toUpperCase() + t.slice(1), ...out } : out;
}
// Everything said about a dish in one go: "palak paneer, sabji, every two weeks". Any part may be missing.
export function readDish(text) {
  let t = flat(text).trim();
  const out = {};
  const often = t.match(
    /^(.*?) ?\b((?:only |sirf |sirph |just )?(?:every|once|twice|har|weekly|monthly|biweekly|fortnightly|sometimes|rarely|kabhi|on saturdays?|saturdays?|shanivar|in winters?|winters?|sardi|sardiyon|(?:two|three|do|teen|ek|2|3) (?:weeks?|hafte|hafta)|mahine|hafte|weeks?|months?)\b.*)$/,
  );
  if (often && readOften(often[2])) {
    t = often[1];
    Object.assign(out, readOften(often[2]));
  }
  const kind = t.match(
    /^(.*?) ?\b(?:(?:its|it is|is|which is|hai|for|as) )?(?:an? )?(sabji|sabzi|subji|subzi|sabjee|sabzee|vegetable|dal|daal|lentil|breakfast|nashta|sweet|dessert|meetha|mitha|full lunch|full meal|one pot|on its own|by itself)(?: hai)?$/,
  );
  if (kind) {
    out.role = readKind(kind[2]);
    // "Moong dal" and "lauki ki sabji" are whole names, not a name and a kind.
    if (
      !kind[1] ||
      !(
        / (ka|ki|ke)$/.test(kind[1]) ||
        (out.role === 'dal' && !/ (its|it is|is|which is|for|as|a) (a )?(dal|daal|lentil)$/.test(t))
      )
    )
      t = kind[1];
  } else if (readKind(t) === 'dal') out.role = 'dal';
  return { ...out, ...readName(t) };
}
export function traits(name) {
  const w = flat(name).trim().split(' ').map(sound);
  return {
    veg: findVeg(name, []),
    like: ['aloo', 'baingan', 'paneer', 'moong', 'masoor', 'jawein', 'paratha'].filter((x) =>
      w.includes(sound(x)),
    ),
  };
}
export function sameName(name, dishes) {
  const key = (n) => flat(n).trim().split(' ').map(sound).join(' ');
  return dishes.find((d) => namesOf(d).some((n) => key(n) === key(name)));
}
// The list with a new dish on it, or with one that had been removed back again.
export function withDish(s, a, veg = []) {
  const hi = inHindi(a.name),
    own = traits(a.name),
    old = sameName(a.name, s.dishes),
    id = old?.id ?? 'own-' + Date.now().toString(36);
  const added = {
    id,
    aka: [],
    ...a,
    ...(hi && { hi }),
    hidden: false,
    veg: [...new Set([...own.veg, ...veg])],
    like: own.like,
  };
  return [
    {
      ...s,
      dishes: old
        ? s.dishes.map((d) => (d.id === id ? { ...d, ...added, aka: d.aka } : d))
        : [...s.dishes, added],
    },
    id,
  ];
}
