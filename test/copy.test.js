import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCopy, readCopy } from '../src/logic/copy.js';
import { DISHES, SETTINGS } from '../src/logic/dishes.js';
import { logMeal, setAway } from '../src/logic/rules.js';
import { commit, withBreakfast } from '../src/logic/household.js';

const empty = () => ({
  version: 5,
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: {},
  pins: {},
  extras: {},
  away: {},
  skips: { '2026-12-24': ['rajma'] },
  veg: [{ name: 'gobi', date: '2026-12-24' }],
  theme: 'navy',
});
function full() {
  let s = logMeal(empty(), '2026-12-20', ['rajma', 'poha']);
  s = logMeal(s, '2026-12-21', ['gobi-paratha'], false, 'dinner');
  s = logMeal(s, '2026-12-22', [], true);
  s = setAway(s, '2026-12-23', 'lunch', 'order');
  s = commit(s, '2099-01-01', ['arhar', 'gobi-aloo']);
  s = commit(s, '2099-01-02', ['poha'], 'breakfast');
  return withBreakfast(s, 'बेसन टोस्ट')[0];
}
const changed = (f) => {
  const copy = JSON.parse(makeCopy(full(), '2026-12-26'));
  f(copy.household, copy);
  return JSON.stringify(copy);
};

test('a copy comes back whole, without the colour of the phone', () => {
  const s = full(),
    { theme, ...rest } = s;
  assert.equal(theme, 'navy');
  const got = readCopy(makeCopy(s, '2026-12-26'));
  assert.equal(got.date, '2026-12-26');
  assert.deepEqual(got.household, JSON.parse(JSON.stringify(rest)));
});
test('a copy from an older version is brought up to date', () => {
  const got = readCopy(
    changed((s) => {
      s.version = 1;
      s.dishes.find((d) => d.id === 'lauki-chana').role = 'full';
    }),
  );
  assert.equal(got.household.version, 5);
  assert.equal(got.household.dishes.find((d) => d.id === 'lauki-chana').role, 'dal');
});
test('a plan for a dish that is not on the list is left out', () => {
  const got = readCopy(
    changed((s) => {
      s.extras['2099-01-02'].breakfast.push('gone');
    }),
  );
  assert.deepEqual(got.household.extras['2099-01-02'].breakfast, ['poha']);
});
test('other files and damaged copies are refused', () => {
  for (const text of ['', 'hello', '[]', 'null', '{}', '{"app":"next-meal","date":"2026-12-26"}'])
    assert.equal(readCopy(text), null, text);
  const damage = {
    'cut short': (s) => delete s.days,
    'no dishes': (s) => (s.dishes = []),
    'a dish twice': (s) => s.dishes.push(s.dishes[0]),
    'a dish without a name': (s) => (s.dishes[0].name = ''),
    'an unknown kind': (s) => (s.dishes[0].role = 'soup'),
    'no rhythm': (s) => (s.dishes[0].every = 0),
    'a name the records cannot hold': (s) => (s.dishes[0].id = '__x__'),
    'an impossible date': (s) => (s.days['2026-02-31'] = { dishes: [] }),
    'a wrong meal': (s) => (s.away['2026-12-23'] = { tea: 'out' }),
    'text for a list': (s) => (s.pins['2099-01-01'] = 'arhar'),
    'empty settings': (s) => (s.settings = {}),
    'another app': (_, copy) => (copy.app = 'other'),
  };
  for (const [what, f] of Object.entries(damage)) assert.equal(readCopy(changed(f)), null, what);
});
