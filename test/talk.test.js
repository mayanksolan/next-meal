import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DISHES, SETTINGS } from '../src/logic/dishes.js';
import { addDays, awayOn, byId, logMeal } from '../src/logic/rules.js';
import { today } from '../src/logic/dates.js';
import { saveDay } from '../src/logic/household.js';
import * as store from '../src/state/store.js';
import { answer, startAdding, talk } from '../src/state/talk.js';

const NOW = today(), TOMORROW = addDays(NOW, 1), YESTERDAY = addDays(NOW, -1);
const empty = () => ({ dishes: structuredClone(DISHES), settings: SETTINGS, days: {}, pins: {}, extras: {}, away: {}, skips: {}, veg: [], theme: 'turmeric' });
const say = (...lines) => { for (const l of lines) answer([l]); return talk.get(); };
beforeEach(() => { store.set(empty()); talk.set({ said: '', title: '', lines: [], buttons: [], status: 'none', proposal: null, pending: null, add: null, problem: '' }); });

test('a dal and a sabji named together are saved for yesterday', () => { say('arhar dal and gobi aloo yesterday'); assert.deepEqual(store.get().days[YESTERDAY].dishes, ['arhar', 'gobi-aloo']); });
test('the app asks which meal a paratha is for', () => {
  assert.equal(say('gobi paratha').pending.type, 'meal'); assert.deepEqual(store.get().days, {});
  say('dinner'); assert.deepEqual(store.get().days[NOW], { dishes: ['gobi-paratha'], at: { 'gobi-paratha': 'dinner' } });
});
test('a clear request is not blocked by the question about the meal', () => assert.equal(say('we ate out', 'tell the cook').title, 'For the cook'));
test('eating out can be planned, and undone', () => { say('eating out for breakfast tomorrow'); assert.equal(awayOn(store.get(), TOMORROW, 'breakfast'), 'out'); say('undo'); assert.equal(awayOn(store.get(), TOMORROW, 'breakfast'), null); });
test('a new dish is added by answering one question at a time', () => {
  startAdding(); say('kaddu dal', 'dal'); assert.match(talk.get().lines[0], /on its own/); say('with a sabji', 'every 2 weeks'); assert.match(talk.get().lines[0], /soaking/);
  say('yes'); assert.equal(talk.get().title, 'Add kaddu dal?'); say('yes');
  const d = store.get().dishes.at(-1); assert.deepEqual([d.name, d.role, d.every, d.soak], ['Kaddu dal', 'dal', 14, true]);
});
test('a dish already on the list is not added twice', () => { startAdding(); say('rajma'); assert.match(talk.get().lines[0], /already on your list/); assert.equal(store.get().dishes.length, DISHES.length); });
test('something not understood keeps the suggestion on screen', () => { say('whats for lunch'); const { proposal } = talk.get(); assert.ok(proposal); assert.deepEqual(say('blue sky over there').proposal, proposal); });

test('saving a day replaces it, with a different choice for each meal', () => {
  const s = saveDay(logMeal(empty(), YESTERDAY, ['chole']), YESTERDAY, { picks: { lunch: ['rajma', 'gobi-aloo'], breakfast: ['poha'] }, away: { dinner: 'out' } });
  assert.deepEqual(s.days[YESTERDAY].dishes, ['poha', 'rajma', 'gobi-aloo']); assert.equal(awayOn(s, YESTERDAY, 'dinner'), 'out');
});
test('saving a coming day only plans it', () => {
  const s = saveDay(empty(), TOMORROW, { picks: { lunch: ['rajma'], breakfast: ['poha'] } });
  assert.deepEqual([s.days, s.pins, s.extras], [{}, { [TOMORROW]: ['rajma'] }, { [TOMORROW]: { breakfast: ['poha'] } }]); assert.ok(byId(s, 'rajma'));
});
test('lobiya with a new sabji is saved for today with one yes, and one undo takes back both', () => {
  say('whats for lunch', 'today we are making lobia and tomato aloo'); assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
  say('yes'); const added = store.get().dishes.at(-1);
  assert.deepEqual([added.name, added.role], ['Tomato aloo', 'sabji']); assert.deepEqual(store.get().days[NOW].dishes, ['lobiya', added.id]);
  say('undo'); assert.deepEqual(store.get().days, {}); assert.equal(store.get().dishes.length, DISHES.length);
});
test('saying no to the new dish keeps the one that is known', () => { say('we are making lobia and tomato aloo', 'no'); assert.match(talk.get().title, /^Lobiya and /); assert.equal(store.get().dishes.length, DISHES.length); });
test('soaking is asked about for an idea, not for what is already being made', () => {
  assert.match(say("let's make lobia").title, /soaked/); assert.doesNotMatch(say('we are making lobia').title, /soaked/);
});
test('"we are making" is about today even when tomorrow is on screen', () => { say('arhar dal and gobi aloo', 'whats for lunch', 'we made lobia and gobi aloo'); assert.deepEqual(store.get().days[NOW].dishes, ['lobiya', 'gobi-aloo']); });
test('a new dish can be a full meal on its own', () => {
  startAdding(); say('mooli paratha', 'breakfast'); assert.match(talk.get().lines[0], /full meal for lunch or dinner/);
  say('yes', 'every 2 weeks', 'yes'); let d = store.get().dishes.at(-1); assert.deepEqual([d.role, d.alsoLunch, 'alone' in d], ['breakfast', true, false]);
  startAdding(); say('veg biryani', 'sabji', 'on its own', 'every 2 weeks', 'yes'); d = store.get().dishes.at(-1); assert.deepEqual([d.name, d.role], ['Veg biryani', 'full']);
  startAdding(); say('dal fry', 'dal', 'we eat it with a sabji', 'every week', 'no', 'yes'); d = store.get().dishes.at(-1); assert.deepEqual([d.role, d.soak], ['dal', false]);
});
