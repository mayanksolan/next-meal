import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DISHES, SETTINGS } from '../src/logic/dishes.js';
import { addDays, awayOn, byId, logMeal } from '../src/logic/rules.js';
import { clock, today } from '../src/logic/dates.js';
import { breakfastPlan, lunchPlan, saveDay, withBreakfast } from '../src/logic/household.js';
import * as store from '../src/state/store.js';
import { answer, start, talk } from '../src/state/talk/index.js';

const NOW = today(),
  TOMORROW = addDays(NOW, 1),
  YESTERDAY = addDays(NOW, -1);
const empty = () => ({
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: {},
  pins: {},
  extras: {},
  away: {},
  skips: {},
  veg: [],
  theme: 'turmeric',
});
const say = (...lines) => {
  for (const l of lines) answer([l]);
  return talk.get();
};
beforeEach(() => {
  clock.hour = () => 10;
  store.set(empty());
  talk.set({
    said: '',
    title: '',
    lines: [],
    buttons: [],
    status: 'none',
    proposal: null,
    pending: null,
    add: null,
    problem: '',
  });
});

const startAdding = () => {
  start();
  answer(['add a dish']);
};
test('a dal and a sabji named together are saved for yesterday', () => {
  say('arhar dal and gobi aloo yesterday');
  assert.deepEqual(store.get().days[YESTERDAY].dishes, ['arhar', 'gobi-aloo']);
});
test('the app asks which meal a paratha is for', () => {
  assert.equal(say('gobi paratha').pending.type, 'meal');
  assert.deepEqual(store.get().days, {});
  say('dinner');
  assert.deepEqual(store.get().days[NOW], {
    dishes: ['gobi-paratha'],
    at: { 'gobi-paratha': 'dinner' },
  });
});
test('a clear request is not blocked by the question about the meal', () =>
  assert.equal(say('we ate out', 'tell the cook').title, 'For the cook'));
test('eating out can be planned, and undone', () => {
  say('eating out for breakfast tomorrow');
  assert.equal(awayOn(store.get(), TOMORROW, 'breakfast'), 'out');
  say('undo');
  assert.equal(awayOn(store.get(), TOMORROW, 'breakfast'), null);
});
test('a new dish is added by answering one question at a time', () => {
  startAdding();
  say('kaddu dal', 'dal');
  assert.match(talk.get().lines[0], /on its own/);
  say('with a sabji', 'every 2 weeks');
  assert.match(talk.get().lines[0], /soaking/);
  say('yes');
  assert.equal(talk.get().title, 'Add kaddu dal?');
  say('yes');
  const d = store.get().dishes.at(-1);
  assert.deepEqual([d.name, d.role, d.every, d.soak], ['Kaddu dal', 'dal', 14, true]);
});
test('a dish already on the list is not added twice', () => {
  startAdding();
  say('rajma');
  assert.match(talk.get().lines[0], /already on your list/);
  assert.equal(store.get().dishes.length, DISHES.length);
});
test('something not understood keeps the suggestion on screen', () => {
  say('whats for lunch');
  const { proposal } = talk.get();
  assert.ok(proposal);
  assert.deepEqual(say('blue sky over there').proposal, proposal);
});

test('saving a day replaces it, with a different choice for each meal', () => {
  const s = saveDay(logMeal(empty(), YESTERDAY, ['chole']), YESTERDAY, {
    picks: { lunch: ['rajma', 'gobi-aloo'], breakfast: ['poha'] },
    away: { dinner: 'out' },
  });
  assert.deepEqual(s.days[YESTERDAY].dishes, ['poha', 'rajma', 'gobi-aloo']);
  assert.equal(awayOn(s, YESTERDAY, 'dinner'), 'out');
});
test('saving a coming day only plans it', () => {
  const s = saveDay(empty(), TOMORROW, { picks: { lunch: ['rajma'], breakfast: ['poha'] } });
  assert.deepEqual(
    [s.days, s.pins, s.extras],
    [{}, { [TOMORROW]: ['rajma'] }, { [TOMORROW]: { breakfast: ['poha'] } }],
  );
  assert.ok(byId(s, 'rajma'));
});
test('lobiya with a new sabji is saved for today with one yes, and one undo takes back both', () => {
  say('whats for lunch', 'today we are making lobia and tomato aloo');
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
  say('yes');
  const added = store.get().dishes.at(-1);
  assert.deepEqual([added.name, added.role], ['Tomato aloo', 'sabji']);
  assert.deepEqual(store.get().days[NOW].dishes, ['lobiya', added.id]);
  say('undo');
  assert.deepEqual(store.get().days, {});
  assert.equal(store.get().dishes.length, DISHES.length);
});
test('saying no to the new dish keeps the one that is known', () => {
  say('we are making lobia and tomato aloo', 'no');
  assert.match(talk.get().title, /^Lobiya and /);
  assert.equal(store.get().dishes.length, DISHES.length);
});
test('soaking is asked about for an idea, not for what is already being made', () => {
  assert.match(say("let's make lobia").title, /soaked/);
  assert.doesNotMatch(say('we are making lobia').title, /soaked/);
});
test('"we are making" is about today even when tomorrow is on screen', () => {
  say('arhar dal and gobi aloo', 'whats for lunch', 'we made lobia and gobi aloo');
  assert.deepEqual(store.get().days[NOW].dishes, ['lobiya', 'gobi-aloo']);
});
test('a new dish can be a full meal on its own', () => {
  startAdding();
  say('mooli paratha', 'breakfast');
  assert.match(talk.get().lines[0], /full meal for lunch or dinner/);
  say('yes', 'every 2 weeks', 'yes');
  let d = store.get().dishes.at(-1);
  assert.deepEqual([d.role, d.alsoLunch, 'alone' in d], ['breakfast', true, false]);
  startAdding();
  say('veg biryani', 'sabji', 'on its own', 'every 2 weeks', 'yes');
  d = store.get().dishes.at(-1);
  assert.deepEqual([d.name, d.role], ['Veg biryani', 'full']);
  startAdding();
  say('dal fry', 'dal', 'we eat it with a sabji', 'every week', 'no', 'yes');
  d = store.get().dishes.at(-1);
  assert.deepEqual([d.role, d.soak], ['dal', false]);
});
test('a breakfast that is not on the list is added and saved with one yes', () => {
  for (const words of [
    'today we have aloo gobi sandwich for breakfast',
    'breakfast is aloo gobi ka sandwich',
    'aaj nashte mein aloo gobi sandwich bana hai',
    'आज नाश्ते में आलू गोभी सैंडविच बना है',
  ]) {
    store.set(empty());
    say(words);
    assert.equal(talk.get().title, 'Aloo gobi sandwich?', words);
    assert.deepEqual(store.get().days, {});
    say('yes');
    const d = store.get().dishes.at(-1);
    assert.deepEqual([d.name, d.role], ['Aloo gobi sandwich', 'breakfast']);
    assert.deepEqual(store.get().days[NOW].dishes, [d.id], words);
    say('undo');
    assert.equal(store.get().dishes.length, DISHES.length);
  }
  say('breakfast is cornflakes', 'yes');
  assert.equal(store.get().dishes.at(-1).name, 'Cornflakes');
});
test('aloo sandwich and aloo gobi sandwich are two dishes, also for a family with the old list', () => {
  const s = empty();
  s.dishes.find((d) => d.id === 'sandwich').aka = ['sandwich', 'aloo gobi sandwich'];
  store.set(s);
  say('aloo gobi sandwich for breakfast today', 'yes');
  const id = store.get().dishes.at(-1).id;
  assert.notEqual(id, 'sandwich');
  store.set({ ...store.get(), days: {} });
  say('aloo gobi sandwich for breakfast today');
  assert.deepEqual(store.get().days[NOW].dishes, [id]);
  store.set({ ...store.get(), days: {} });
  say('aloo sandwich for breakfast today');
  assert.deepEqual(store.get().days[NOW].dishes, ['sandwich']);
  store.set(s);
  startAdding();
  say('aloo gobi sandwich');
  assert.doesNotMatch(talk.get().lines[0], /already/);
});
test("today's breakfast is saved for today even when tomorrow is on screen", () => {
  say('arhar dal and gobi aloo', 'whats for lunch', 'today breakfast was poha');
  assert.ok(store.get().days[NOW].dishes.includes('poha'));
});
test('a new breakfast can be refused, and planned for tomorrow', () => {
  say('paneer sandwich for breakfast', 'no');
  assert.equal(store.get().dishes.length, DISHES.length);
  say('paneer sandwich for breakfast tomorrow', 'yes');
  assert.deepEqual(store.get().extras[TOMORROW].breakfast, [store.get().dishes.at(-1).id]);
});
test('"breakfast today" takes any dish by name, then shows what was saved', () => {
  say('Breakfast today', 'bread omelette');
  assert.equal(talk.get().title, 'Bread omelette?');
  say('yes', 'Breakfast today');
  assert.equal(talk.get().title, 'Bread omelette');
  assert.match(talk.get().lines[0], /^Saved for breakfast today/);
});
test('before 5 pm the mic shows the lunch saved today, and a dish then named replaces it', () => {
  clock.hour = () => 14;
  say('arhar dal and gobi aloo today');
  start();
  assert.match(talk.get().title, /^Arhar dal/);
  assert.equal(talk.get().proposal, null);
  say('we made lobia and gobi aloo');
  assert.deepEqual(store.get().days[NOW].dishes, ['lobiya', 'gobi-aloo']);
});
test('from 5 pm the mic is about a coming lunch, and an unsaved lunch is no longer suggested for today', () => {
  clock.hour = () => 17;
  start();
  assert.ok(talk.get().proposal.date > NOW);
  assert.equal(lunchPlan(store.get(), TOMORROW).has(NOW), false);
  assert.deepEqual(breakfastPlan(store.get(), NOW, TOMORROW).get(NOW), []);
});
test('breakfast can be asked for by day', () => {
  say('breakfast tomorrow');
  assert.deepEqual([talk.get().proposal.date, talk.get().proposal.breakfast], [TOMORROW, true]);
});
test('a typed breakfast is found on the list, or added to it', () => {
  assert.equal(withBreakfast(empty(), 'poha')[1], 'poha');
  const [s, id] = withBreakfast(empty(), 'cornflakes');
  assert.deepEqual([byId(s, id).name, byId(s, id).role], ['Cornflakes', 'breakfast']);
});

test('leftovers are saved without a dish, so what was due stays due', () => {
  assert.equal(say('leftovers today').title, 'Leftovers today');
  assert.deepEqual(store.get().days[NOW], { dishes: [], leftovers: true });
  assert.match(say('tell the cook').lines[0], /leftovers, no lunch to make/);
});
test('the cook hears about lunch, tomorrow’s breakfast and what to soak', () => {
  store.set({ ...empty(), pins: { [NOW]: ['arhar', 'gobi-aloo'], [TOMORROW]: ['rajma'] } });
  const { title, lines } = say('tell the cook');
  assert.equal(title, 'For the cook');
  assert.equal(lines[0], 'Today: Arhar dal and gobi aloo.');
  assert.match(lines[1], /^Tomorrow's breakfast, if there is time: /);
  assert.equal(lines[2], 'Soak tonight: rajma.');
  assert.match(say('eating out for lunch today', 'tell the cook').lines[0], /no lunch to make/);
});
test('when a dish was last made', () => {
  assert.match(say('when did we last make rajma').lines[0], /Not saved/);
  say('arhar dal and gobi aloo yesterday', 'when did we last make arhar dal');
  assert.match(talk.get().lines[0], /^Last made yesterday, on /);
});
test('vegetables are remembered when bought and forgotten when finished', () => {
  say('we bought palak');
  assert.deepEqual(store.get().veg, [{ name: 'palak', date: NOW }]);
  assert.equal(say('palak is finished').title, 'Palak');
  assert.deepEqual(store.get().veg, []);
});
test('for a vegetable with no dish, the app asks what is made with it', () => {
  say('we bought kaddu', 'gobi aloo');
  assert.ok(byId(store.get(), 'gobi-aloo').veg.includes('kaddu'));
  store.set(empty());
  assert.equal(say('we bought kaddu', 'kaddu ki sabji').add.name, 'Kaddu sabji');
});
test('another sabji, another dal, or not this dish', () => {
  const ids = () => talk.get().proposal.ids,
    [dal, sabji] = say('whats for lunch').proposal.ids;
  say('different sabji');
  assert.equal(ids()[0], dal);
  assert.notEqual(ids()[1], sabji);
  store.set(empty());
  say('whats for lunch', 'different dal');
  assert.notEqual(ids()[0], dal);
  assert.equal(ids()[1], sabji);
  store.set(empty());
  say(`not ${byId(store.get(), dal).name}`);
  assert.ok(!ids().includes(dal));
  store.set(empty());
  assert.ok(byId(store.get(), say('something quick').proposal.ids[0]).quick);
});
test('another breakfast is offered, and yes saves it', () => {
  const [first] = say('breakfast today').proposal.ids,
    [second] = say('something else').proposal.ids;
  assert.notEqual(second, first);
  say('yes');
  assert.deepEqual(store.get().days[NOW].dishes, [second]);
  assert.match(say('breakfast today').lines[0], /Saved for breakfast/);
});
test('a dish that is not soaked is planned for tomorrow', () => {
  assert.equal(say("let's make lobia").pending.type, 'soak');
  say('no');
  assert.deepEqual(store.get().days, {});
  assert.equal(store.get().pins[TOMORROW][0], 'lobiya');
});
