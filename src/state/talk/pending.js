// Answers to a question the app has just asked. Returns undefined to treat it as a new request.
import * as store from '../store.js';
import { save } from '../save.js';
import { addDays } from '../../logic/rules.js';
import { readMeal } from '../../logic/understand.js';
import { readName, readYesNo, withDish } from '../../logic/adddish.js';
import { today } from '../../logic/dates.js';
import { tr } from '../../logic/lang.js';
import { S, reply } from './core.js';
import { propose } from './suggesting.js';
import { saved, savedAway, askMeal, make } from './saving.js';
import { startAdd } from './adding.js';

export function answerPending(p, r, heard, date) {
  const now = today();
  if (
    p.type === 'soak' &&
    r.type === 'make' &&
    r.dishes.every((id) => p.ids.includes(id)) &&
    readYesNo(heard[0])
  )
    return saved(now, p.ids);
  if (p.type === 'soak' && ['yes', 'other', 'reject'].includes(r.type))
    return saved(r.type === 'yes' ? now : addDays(now, 1), p.ids);
  if (p.type === 'new' && r.type === 'yes') {
    const [s, id] = withDish(S(), p.dish);
    if (p.meal) return saved(p.date, [id], p.meal, s);
    save(s);
    return askMeal([id], p.date);
  }
  if (p.type === 'new' && ['other', 'reject'].includes(r.type))
    return reply(tr('Not added', 'नहीं जोड़ा'), [
      tr('What was it? Say the dish again.', 'क्या था? डिश फिर से बोलिए।'),
    ]);
  if (p.type === 'both' && r.type === 'yes') {
    const [s, id] = withDish(S(), { name: p.name, role: p.role, every: 14 });
    return saved(p.date, [...p.request.dishes, id], p.meal, s);
  }
  if (p.type === 'both' && ['other', 'reject'].includes(r.type))
    return make(p.request.dishes, p.date, p.request.day, p.meal, true);
  if (p.type === 'veg' && !['stop', 'undo', 'other', 'away'].includes(r.type)) {
    if (r.type !== 'make')
      return startAdd({
        name: readName((r.name ?? heard[0]).replace(/^(we (usually )?make|just) /i, '')).name,
        role: 'sabji',
        veg: [p.name],
        date,
      });
    const s = S();
    store.set({
      ...s,
      dishes: s.dishes.map((d) =>
        r.dishes.includes(d.id) ? { ...d, veg: [...d.veg, p.name] } : d,
      ),
      veg: [...s.veg, { name: p.name, date: now }],
    });
    return propose(date);
  }
  if (p.type === 'meal' && !['stop', 'undo'].includes(r.type)) {
    const meal = heard.map(readMeal).find(Boolean);
    if (meal) return p.how ? savedAway(p.date, meal, p.how) : saved(p.date, p.ids, meal);
    if (['unknown', 'yes', 'other'].includes(r.type)) return askMeal(p.ids, p.date, p.how);
  }
  return undefined;
}
