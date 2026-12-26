import test from 'node:test';
import assert from 'node:assert/strict';
import { DISHES, SETTINGS } from '../src/logic/dishes.js';
import { logMeal, setAway } from '../src/logic/rules.js';
import { apply, changes, fromRecords, toRecords } from '../src/logic/shared.js';

const start = () => ({
  version: 5,
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: {},
  pins: {},
  extras: {},
  away: {},
  skips: {},
  veg: [{ name: 'gobi', date: '2026-12-20' }],
});
const both = (records, ...lists) => fromRecords(lists.reduce(apply, records));

test('a household comes back the same from its records', () => {
  const s = setAway(
    logMeal(
      { ...start(), pins: { '2027-01-02': ['rajma'] }, skips: { '2026-12-24': ['poha'] } },
      '2026-12-24',
      ['arhar', 'gobi-aloo'],
    ),
    '2026-12-23',
    'dinner',
    'out',
  );
  assert.deepEqual(fromRecords(toRecords(s)), s);
  assert.deepEqual(Object.keys(toRecords(s)).sort(), ['2026-12', '2027-01', 'dishes', 'home']);
});
test('nothing changed means nothing is sent', () =>
  assert.deepEqual(
    changes(start(), fromRecords(JSON.parse(JSON.stringify(toRecords(start()))))),
    [],
  ));
test('saving a lunch sends only that day', () => {
  const s = start();
  assert.deepEqual(
    changes(s, logMeal(s, '2026-12-24', ['arhar'])).map((c) => c.path),
    [['2026-12', 'days', '2026-12-24']],
  );
});
test('two people saving different things at once keep both', () => {
  const s = start(),
    a = changes(s, logMeal(s, '2026-12-24', ['arhar'])),
    b = changes(s, logMeal(s, '2026-12-23', ['rajma'])),
    c = changes(s, {
      ...s,
      dishes: s.dishes.map((d) => (d.id === 'poha' ? { ...d, hidden: true } : d)),
    });
  const now = both(toRecords(s), a, b, c);
  assert.deepEqual(
    [
      now.days['2026-12-24'].dishes,
      now.days['2026-12-23'].dishes,
      now.dishes.find((d) => d.id === 'poha').hidden,
    ],
    [['arhar'], ['rajma'], true],
  );
});
test('undo takes back one change and keeps what others saved since', () => {
  const s = start(),
    mine = logMeal(s, '2026-12-24', ['arhar']),
    theirs = changes(s, logMeal(s, '2026-12-23', ['rajma']));
  assert.deepEqual(
    Object.keys(both(toRecords(s), changes(s, mine), theirs, changes(mine, s)).days),
    ['2026-12-23'],
  );
});
test('a vegetable that is finished is removed for everyone', () => {
  const s = start();
  assert.deepEqual(both(toRecords(s), changes(s, { ...s, veg: [] })).veg, []);
});
test('a new dish goes after the usual ones, in the same order on every phone', () => {
  const s = start(),
    now = both(
      toRecords(s),
      changes(s, {
        ...s,
        dishes: [
          { id: 'own-a', name: 'Kadhi pakoda', role: 'dal', every: 14, veg: [], like: [], aka: [] },
          ...s.dishes,
        ],
      }),
    );
  assert.equal(now.dishes.at(-1).id, 'own-a');
});
