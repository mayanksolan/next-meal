import test from 'node:test';
import assert from 'node:assert/strict';
import { DISHES, SETTINGS } from '../src/logic/dishes.js';
import { migrate } from '../src/logic/migrate.js';
import {
  suggest,
  forecast,
  breakfast,
  focusDay,
  addDays,
  lastMade,
  logMeal,
  soakTonight,
  lunchDone,
  mealOf,
  byId,
  breakfastDay,
  lunchDay,
  breakfasts,
  awayOn,
  setAway,
  clearAway,
  nextCookDay,
} from '../src/logic/rules.js';

const state = (log = {}, more = {}) => ({
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: log,
  pins: {},
  skips: {},
  veg: [],
  ...more,
});
const on = (...ids) => ({ dishes: ids });
const MON = '2026-12-21',
  TUE = '2026-12-22',
  WED = '2026-12-23',
  SAT = '2026-12-26',
  SUN = '2026-12-27';
const all = (date) => Object.fromEntries(DISHES.map((x, i) => [addDays(date, -1 - i), on(x.id)]));

test('dates cross months and years', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
test('the dish most overdue for its rhythm comes first', () => {
  const log = all(WED);
  log['2026-11-01'] = on('arhar');
  delete log[addDays(WED, -1)];
  assert.equal(suggest(state(log), WED).main.id, 'arhar');
});
test('works with an empty history', () => {
  const s = suggest(state(), WED);
  assert.ok(s.main);
  assert.ok(s.sabji || s.main.role === 'full');
});
test('Saturday turn dishes are suggested only on Saturday', () => {
  for (let i = 0; i < 6; i++) {
    const day = addDays(MON, i),
      s = suggest(state(), day);
    assert.equal(Boolean(s.main.saturday), day === SAT, day);
  }
});
test('Saturday picks the one made longest ago', () => {
  const log = {
    '2026-12-19': on('rajma'),
    '2026-12-12': on('kadhi'),
    '2026-12-05': on('kaale-chane'),
    '2026-11-28': on('dal-makhani'),
    '2026-11-14': on('chole'),
  };
  assert.equal(suggest(state(log), SAT).main.id, 'chole');
});
test('a Saturday dish made midweek goes to the back', () => {
  const log = {
    '2026-12-19': on('rajma'),
    '2026-12-12': on('kadhi'),
    '2026-12-05': on('kaale-chane'),
    '2026-11-28': on('dal-makhani'),
    '2026-11-14': on('chole'),
    [TUE]: on('chole'),
  };
  assert.equal(suggest(state(log), SAT).main.id, 'dal-makhani');
});
test('Saturday also has a sabji', () => assert.equal(suggest(state(), SAT).sabji.role, 'sabji'));
test('Sunday is free', () => assert.equal(suggest(state(), SUN).free, true));
test('lauki chana dal comes with a sabji', () => {
  const s = suggest(state({}, { pins: { [WED]: ['lauki-chana'] } }), WED);
  assert.equal(s.main.id, 'lauki-chana');
  assert.equal(s.sabji.role, 'sabji');
});
test('every cooking day has a dal and a sabji, or a full lunch', () => {
  for (const x of forecast(state(), MON, 42))
    if (!x.free) assert.equal(Boolean(x.sabji), x.main.role !== 'full', x.date);
});
test('saag with makke ki roti is a lunch on its own', () => {
  const s = suggest(state({}, { pins: { [WED]: ['saag'] } }), WED);
  assert.equal(s.main.id, 'saag');
  assert.equal(s.sabji, null);
});
test('older saved copies get the saag change once', () => {
  const now = migrate({
    version: 2,
    days: {},
    dishes: [{ id: 'saag', name: 'Saag', role: 'sabji', every: 7 }],
  }).dishes[0];
  assert.equal(now.role, 'full');
  assert.equal(now.every, 7);
  assert.equal(
    migrate({ version: 3, dishes: [{ id: 'saag', name: 'Saag', role: 'sabji' }] }).dishes[0].role,
    'sabji',
  );
});
const PARATHAS = ['aloo-pyaaz-paratha', 'gobi-paratha', 'aloo-gobi-paratha'];
test('parathas are suggested for breakfast, never for lunch by themselves', () => {
  assert.ok(!forecast(state(), MON, 70).some((x) => PARATHAS.includes(x.main?.id)));
  let s = state();
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    const day = addDays(MON, i),
      b = breakfast(s, day);
    seen.add(b.id);
    s = logMeal(s, day, [b.id]);
  }
  for (const id of PARATHAS) assert.ok(seen.has(id), id);
});
test('a paratha for breakfast leaves lunch open', () => {
  const s = logMeal(state(), WED, ['gobi-paratha']);
  assert.equal(lunchDone(s, WED), false);
  assert.equal(focusDay(s, WED), WED);
});
test('a paratha for lunch is the whole lunch', () => {
  const s = logMeal(state(), WED, ['gobi-paratha'], false, 'lunch');
  assert.equal(lunchDone(s, WED), true);
  assert.equal(mealOf(s, WED, byId(s, 'gobi-paratha')), 'lunch');
  const p = suggest(state({}, { pins: { [WED]: ['gobi-paratha'] } }), WED);
  assert.equal(p.main.id, 'gobi-paratha');
  assert.equal(p.sabji, null);
});
test('dinner sits beside breakfast and lunch without replacing them', () => {
  let s = logMeal(state(), WED, ['poha']);
  s = logMeal(s, WED, ['arhar', 'gobi-aloo']);
  s = logMeal(s, WED, ['gobi-paratha'], false, 'dinner');
  assert.deepEqual(s.days[WED].dishes, ['poha', 'arhar', 'gobi-aloo', 'gobi-paratha']);
  assert.equal(lastMade(s, 'gobi-paratha', SAT), WED);
  s = logMeal(s, WED, ['rajma'], false, 'dinner');
  assert.deepEqual(s.days[WED].dishes, ['poha', 'arhar', 'gobi-aloo', 'rajma']);
});
test('breakfast is for today in the morning and tomorrow afterwards', () => {
  assert.equal(breakfastDay(WED, 8), WED);
  assert.equal(breakfastDay(WED, 16), WED);
  assert.equal(breakfastDay(WED, 17), addDays(WED, 1));
});
test('the calendar starts with the same breakfast as the suggestion and does not repeat it next day', () => {
  const s = state(),
    f = breakfasts(s, WED, 14);
  assert.equal(f.length, 14);
  assert.equal(f[0].dishes[0].id, breakfast(s, WED).id);
  for (let i = 1; i < f.length; i++)
    assert.notEqual(f[i].dishes[0].id, f[i - 1].dishes[0].id, f[i].date);
});
test('the calendar shows saved and planned breakfasts as they are', () => {
  const next = addDays(WED, 1),
    f = breakfasts(
      state(
        { [WED]: on('poha', 'arhar') },
        { extras: { [next]: { breakfast: ['gobi-paratha'] } } },
      ),
      WED,
      2,
    );
  assert.deepEqual(
    f.map((x) => x.dishes.map((d) => d.id)),
    [['poha'], ['gobi-paratha']],
  );
});
test('eating out for breakfast leaves lunch alone and shows in the calendar', () => {
  const s = setAway(logMeal(state(), WED, ['poha', 'arhar']), WED, 'breakfast', 'out');
  assert.deepEqual(s.days[WED].dishes, ['arhar']);
  assert.equal(lunchDone(s, WED), true);
  assert.equal(lastMade(s, 'poha', SAT), null);
  const f = breakfasts(s, WED, 2);
  assert.equal(f[0].away, 'out');
  assert.equal(f[0].dishes.length, 0);
  assert.equal(f[1].dishes.length, 1);
  assert.equal(lunchDone(setAway(state(), WED, 'breakfast', 'order'), WED), false);
});
test('lunch delivered keeps the dishes due and needs no suggestion', () => {
  const next = addDays(WED, 1),
    due = suggest(state(), WED).main.id,
    s = setAway(state(), WED, 'lunch', 'order');
  assert.equal(suggest(s, WED).main, null);
  assert.equal(focusDay(s, WED), next);
  assert.equal(suggest(s, next).main.id, due);
  assert.equal(forecast(s, WED, 2)[0].done, true);
});
test('a day already planned as eating out is passed over, with nothing to soak', () => {
  const sat = setAway(state(), SAT, 'lunch', 'out');
  assert.equal(soakTonight(sat, addDays(SAT, -1)), null);
  assert.notEqual(nextCookDay(sat, addDays(SAT, -1)), SAT);
});
test('saving a dish replaces eating out for that meal only', () => {
  let s = setAway(setAway(state(), WED, 'breakfast', 'out'), WED, 'dinner', 'order');
  s = logMeal(s, WED, ['poha']);
  assert.equal(awayOn(s, WED, 'breakfast'), null);
  assert.equal(awayOn(s, WED, 'dinner'), 'order');
  assert.deepEqual(clearAway(s, WED, 'dinner').away, {});
});
test('eating out clears the plan and the leftovers of that meal', () => {
  const s = setAway(
    state(
      {},
      { pins: { [WED]: ['rajma'] }, extras: { [WED]: { breakfast: ['poha'], dinner: ['rajma'] } } },
    ),
    WED,
    'lunch',
    'out',
  );
  assert.deepEqual(s.pins, {});
  assert.deepEqual(setAway(s, WED, 'breakfast', 'out').extras, { [WED]: { dinner: ['rajma'] } });
  assert.deepEqual(setAway(logMeal(state(), WED, [], true), WED, 'lunch', 'out').days, {});
});
test('swapping breakfast moves on and leaves lunch alone', () => {
  const s = state(),
    b = breakfast(s, WED).id,
    t = { ...s, skips: { [WED]: [b] } };
  assert.notEqual(breakfast(t, WED).id, b);
  assert.equal(suggest(t, WED).main.id, suggest(s, WED).main.id);
});
test('dinner alone does not count as lunch', () =>
  assert.equal(lunchDone(logMeal(state(), WED, ['rajma'], false, 'dinner'), WED), false));
test('a planned breakfast comes first and leaves the lunch plan alone', () => {
  const s = state({}, { extras: { [WED]: { breakfast: ['gobi-paratha'] } } });
  assert.equal(breakfast(s, WED).id, 'gobi-paratha');
  assert.equal(breakfast(s, WED, true).id, 'gobi-paratha');
  assert.equal(suggest(s, WED).main.role, 'dal');
});
test('older saved copies move parathas to breakfast', () => {
  const m = migrate({
    version: 4,
    dishes: [{ id: 'gobi-paratha', name: 'Gobi paratha', role: 'full', every: 7 }],
  }).dishes[0];
  assert.equal(m.role, 'breakfast');
  assert.equal(m.alsoLunch, true);
  assert.equal(m.every, 7);
});
test('every dish still comes round once the list has grown', () => {
  const f = forecast(state(), MON, 70);
  for (const d of DISHES)
    if (['dal', 'full', 'sabji'].includes(d.role))
      assert.ok(
        f.some((x) => x.main?.id === d.id || x.sabji?.id === d.id),
        d.id,
      );
});
test('older saved copies gain the parathas once', () => {
  const now = migrate({ version: 3, dishes: [{ id: 'own-1', name: 'gobi paratha' }] });
  assert.deepEqual(
    now.dishes.map((d) => d.id),
    ['own-1', 'aloo-pyaaz-paratha', 'aloo-gobi-paratha'],
  );
  assert.equal(migrate(now).dishes.length, 3);
});
test('a dish marked as a full lunch needs no sabji', () => {
  const st = state({}, { pins: { [WED]: ['pulao'] } });
  st.dishes.push({
    id: 'pulao',
    name: 'Pulao',
    role: 'full',
    every: 14,
    veg: [],
    like: [],
    aka: [],
  });
  const s = suggest(st, WED);
  assert.equal(s.main.id, 'pulao');
  assert.equal(s.sabji, null);
});
test('older saved copies get the lauki change and keep their meals', () => {
  const old = {
      version: 1,
      days: { [WED]: on('lauki-chana') },
      dishes: [
        { id: 'lauki-chana', name: 'Lauki chana dal', role: 'full', every: 7 },
        { id: 'own-1', name: 'Pulao', role: 'full' },
      ],
    },
    now = migrate(old);
  assert.equal(now.dishes[0].role, 'dal');
  assert.equal(now.dishes[1].role, 'full');
  assert.deepEqual(now.days, old.days);
  const chosen = {
    version: 2,
    dishes: [{ id: 'lauki-chana', name: 'Lauki chana dal', role: 'full' }],
  };
  assert.equal(migrate(chosen).dishes[0].role, 'full');
});
test('winter dishes stay out of summer', () => {
  for (const x of forecast(state(), '2026-06-01', 42))
    assert.ok(!x.main?.winter && !x.sabji?.winter, x.date);
});
test('winter dishes do appear in winter', () =>
  assert.ok(forecast(state(), '2026-12-01', 21).some((x) => x.main?.winter)));
test('similar dishes are not on consecutive days when avoidable', () => {
  const f = forecast(state(), MON, 6);
  for (let i = 1; i < 6; i++)
    if (f[i].sabji && f[i - 1].sabji && !f[i].sabji.like.includes('aloo'))
      assert.ok(!f[i].sabji.like.some((l) => f[i - 1].sabji.like.includes(l)));
  const s = suggest(state({ [TUE]: on('moong-masoor', 'baingan-aloo') }), WED);
  assert.ok(!s.main.like.some((l) => ['moong', 'masoor'].includes(l)));
  assert.ok(!s.sabji.like.some((l) => ['aloo', 'baingan'].includes(l)));
});
test('kadhai paneer and bhurji take turns', () => {
  const s = state({ '2026-12-10': on('kadhai-paneer') });
  const ids = forecast(s, MON, 28)
    .map((x) => x.sabji?.id)
    .filter((x) => ['kadhai-paneer', 'paneer-bhurji'].includes(x));
  assert.equal(ids[0], 'paneer-bhurji');
  for (let i = 1; i < ids.length; i++) assert.notEqual(ids[i], ids[i - 1]);
});
test('a bought vegetable lifts its dish until it is cooked', () => {
  const s = state(all(WED), { veg: [{ name: 'beans', date: TUE }] });
  s.days[TUE] = on('arhar');
  s.days['2026-12-18'] = on('beans-aloo');
  assert.equal(suggest(s, WED).sabji.id, 'beans-aloo');
  assert.equal(suggest(s, WED).why[suggest(s, WED).sabji.id].veg, 'beans');
  const after = logMeal(s, WED, ['arhar', 'beans-aloo']);
  assert.equal(after.veg.length, 0);
});
test('skipping gives a different dish and keeps the other half', () => {
  const s = state(),
    a = suggest(s, WED),
    b = suggest({ ...s, skips: { [WED]: [a.sabji.id] } }, WED);
  assert.notEqual(b.sabji.id, a.sabji.id);
  assert.equal(b.main.id, a.main.id);
});
test('skipping everything starts again rather than going blank', () =>
  assert.ok(suggest(state({}, { skips: { [WED]: DISHES.map((x) => x.id) } }), WED).main));
test('swapping keeps going round and never sticks on one dish', () => {
  let s = state();
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const id = suggest(s, WED).main.id;
    assert.notEqual(id, seen.at(-1));
    seen.push(id);
    s = { ...s, skips: { [WED]: [...(s.skips[WED] ?? []), id] } };
  }
  assert.equal(
    new Set(seen).size,
    DISHES.filter((d) => ['dal', 'full'].includes(d.role) && !d.saturday).length,
  );
});
test('any dish can be logged on any day', () =>
  assert.deepEqual(logMeal(state(), SUN, ['rajma']).days[SUN].dishes, ['rajma']));
test('a leftover day keeps dishes due', () => {
  const s = state(),
    before = suggest(s, WED).main.id,
    after = logMeal(s, WED, [], true);
  assert.equal(suggest(after, WED).leftovers, true);
  assert.equal(suggest(after, addDays(WED, 1)).main.id, before);
});
test('once today is logged the talk moves to the next cooking day', () => {
  assert.equal(focusDay(state(), WED), WED);
  assert.equal(focusDay(state({ [WED]: on('arhar') }), WED), addDays(WED, 1));
  assert.equal(focusDay(state({ [SAT]: on('rajma') }), SAT), '2026-12-28');
  assert.equal(focusDay(state(), SUN), '2026-12-28');
});
test("breakfast logged first does not hide today's lunch", () => {
  const s = logMeal(state(), WED, ['poha']);
  assert.equal(focusDay(s, WED), WED);
  assert.ok(suggest(s, WED).main);
  assert.deepEqual(logMeal(s, WED, ['arhar', 'saag']).days[WED].dishes, ['poha', 'arhar', 'saag']);
});
test('logging lunch again replaces lunch', () =>
  assert.deepEqual(
    logMeal(logMeal(state(), WED, ['arhar', 'saag']), WED, ['chole']).days[WED].dishes,
    ['chole'],
  ));
test('make-ahead breakfasts only when made ahead', () => {
  assert.ok(breakfast(state(), WED, true).ahead);
  assert.ok(!breakfast(state(), WED).weekend);
});
test('weekend breakfasts come up on weekends', () => assert.ok(breakfast(state(), SUN).weekend));
test('Friday says to soak for Saturday', () =>
  assert.equal(
    soakTonight(state(), '2026-12-25')?.soak,
    suggest(state(), SAT).main.soak ? true : undefined,
  ));
test('hidden dishes are never suggested', () => {
  const s = state();
  s.dishes.forEach((x) => {
    if (x.role === 'dal') x.hidden = x.id !== 'sab-dal';
  });
  assert.equal(suggest(s, WED).main.id, 'sab-dal');
});
test('no dishes at all does not crash', () => {
  const s = { ...state(), dishes: [] };
  assert.equal(suggest(s, WED).main, null);
  assert.equal(breakfast(s, WED), null);
});
test('last made ignores days after the one asked about', () =>
  assert.equal(lastMade(state({ [SAT]: on('rajma') }), 'rajma', WED), null));
test('lunch stays on today until 5 pm, saved or not, and then moves on', () => {
  const saved = state({ [WED]: on('arhar') });
  for (const s of [state(), saved]) {
    assert.equal(lunchDay(s, WED, 16), WED);
    assert.equal(lunchDay(s, WED, 17), addDays(WED, 1));
  }
  assert.equal(lunchDay(state(), SUN, 12), SUN);
  assert.equal(focusDay(state(), WED, 18), addDays(WED, 1));
  assert.equal(focusDay(saved, WED, 13), addDays(WED, 1));
});
