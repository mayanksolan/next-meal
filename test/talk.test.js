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
  startAdding(); say('kaddu dal', 'dal', 'every 2 weeks'); assert.match(talk.get().lines[0], /soaking/);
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
