import test from 'node:test';
import assert from 'node:assert/strict';
import { DISHES } from '../src/logic/dishes.js';
import { understand, findDishes } from '../src/logic/understand.js';
const u = (...t) => understand(t, DISHES);
const ids = (t) => findDishes(t, DISHES).map((d) => d.id);

test('every dish is found by its own name and by each other name', () => {
  for (const d of DISHES)
    for (const n of [d.name, ...d.aka]) assert.deepEqual(ids(`let's make ${n}`), [d.id], n);
});
test('spelling the recogniser might return', () => {
  const heard = {
    'kali masur': 'kali-masoor',
    chhole: 'chole',
    'chole bhature': 'chole',
    'kaale channe': 'kaale-chane',
    'kale chane': 'kaale-chane',
    'bengan bharta': 'baingan-bharta',
    'began aloo': 'baingan-aloo',
    'gobhi aalu': 'gobi-aloo',
    'aalu gobhi': 'gobi-aloo',
    'arhar daal': 'arhar',
    'sub dal': 'sab-dal',
    javein: 'jawein-veg',
    jawain: 'jawein-veg',
    'shimla mirchi aloo': 'shimla-mirch',
    'kadai paneer': 'kadhai-paneer',
    karhi: 'kadhi',
    'suji halwa': 'sooji-halwa',
    'puri aloo': 'poori-aloo',
    rajmah: 'rajma',
    'daal makhni': 'dal-makhani',
    'gajar halva': 'gajar-halwa',
    pauha: 'poha',
    'lauki chana daal': 'lauki-chana',
    'mung masoor': 'moong-masoor',
    'aloo pyaz parantha': 'aloo-pyaaz-paratha',
    'gobhi paratha': 'gobi-paratha',
    'aloo gobhi ka paratha': 'aloo-gobi-paratha',
    'aalu gobi parathe': 'aloo-gobi-paratha',
  };
  for (const [t, id] of Object.entries(heard)) assert.deepEqual(ids(t), [id], t);
});
test('two dishes in one sentence', () =>
  assert.deepEqual(ids("we're making arhar dal and gobi aloo").sort(), ['arhar', 'gobi-aloo']));
test('ordinary talk is not mistaken for a dish', () => {
  for (const t of [
    'what is for lunch today',
    'yes please',
    'something else',
    'we had leftovers',
    'can you show me the calendar',
    'no not that one',
    'sab theek hai',
    'okay done',
  ])
    assert.deepEqual(ids(t), [], t);
});
test('make a dish', () => {
  const r = u("let's make chole");
  assert.equal(r.type, 'make');
  assert.equal(r.dishes[0], 'chole');
  assert.equal(r.day, 0);
});
test('make a dish tomorrow', () => assert.equal(u('chole tomorrow').day, 1));
test('we made a dish yesterday', () => {
  const r = u('we made rajma yesterday');
  assert.equal(r.type, 'make');
  assert.equal(r.day, -1);
});
test('which meal it was for', () => {
  assert.equal(u('gobi paratha for lunch').meal, 'lunch');
  assert.equal(u('we had aloo paratha for dinner yesterday').meal, 'dinner');
  assert.equal(u('gobi paratha nashte mein').meal, 'breakfast');
  assert.equal(u('gobi paratha').meal, undefined);
});
test('eating out and food delivered', () => {
  for (const [t, how, meal] of [
    ['we ate out for breakfast', 'out', 'breakfast'],
    ['we are eating out', 'out'],
    ['we had breakfast out', 'out', 'breakfast'],
    ['going out for dinner', 'out', 'dinner'],
    ['nashta bahar kiya', 'out', 'breakfast'],
    ['we ordered breakfast', 'order', 'breakfast'],
    ['got food delivered', 'order'],
    ['bahar se mangwaya', 'order'],
    ['ordering in tonight', 'order', 'dinner'],
    ['breakfast was delivered', 'order', 'breakfast'],
  ]) {
    const r = u(t);
    assert.equal(r.type, 'away', t);
    assert.equal(r.how, how, t);
    assert.equal(r.meal, meal, t);
  }
  assert.equal(u('we are eating out for breakfast tomorrow').day, 1);
  assert.equal(u('we ate out').past, true);
  assert.equal(u('eating out').past, false);
  for (const t of ['we have beans at home', "let's make rajma", 'something else'])
    assert.notEqual(u(t).type, 'away', t);
});
test('something else', () => {
  for (const t of ['something else', 'another one', 'no', 'kuch aur', 'change it'])
    assert.equal(u(t).type, 'other', t);
});
test('different half', () => {
  assert.deepEqual(u('different sabji'), { type: 'other', role: 'sabji' });
  assert.deepEqual(u('change the dal'), { type: 'other', role: 'dal' });
});
test('not this dish', () => {
  const r = u('not gobi aloo');
  assert.equal(r.type, 'reject');
  assert.equal(r.dishes[0], 'gobi-aloo');
});
test('something quick', () => assert.equal(u('something quick').type, 'quick'));
test('leftovers', () => {
  for (const t of ['we have leftovers', 'leftovers today', 'bacha hua khana hai'])
    assert.equal(u(t).type, 'leftovers', t);
});
test('bought vegetables', () => {
  assert.deepEqual(u("we've bought lauki"), { type: 'bought', veg: ['lauki'] });
  assert.deepEqual(u('we have beans and gobhi at home').veg.sort(), ['beans', 'gobi']);
  assert.deepEqual(u('we bought capsicum').veg, ['shimla mirch']);
});
test('finished vegetables', () =>
  assert.deepEqual(u('the lauki is finished'), { type: 'finished', veg: ['lauki'] }));
test('unknown vegetable', () =>
  assert.deepEqual(u('we bought bhindi'), { type: 'unknownVeg', name: 'bhindi' }));
test('yes, undo and stop', () => {
  for (const t of ['yes', 'haan', 'okay', "we're making this", 'sounds good'])
    assert.equal(u(t).type, 'yes', t);
  assert.equal(u('undo that').type, 'undo');
  assert.equal(u('stop').type, 'stop');
});
test('when did we last make it', () => {
  const r = u('when did we last make rajma');
  assert.equal(r.type, 'last');
  assert.equal(r.dishes[0], 'rajma');
});
test('tell the cook', () => assert.equal(u('tell the cook').type, 'cook'));
test('breakfast', () => assert.equal(u("what's for breakfast").type, 'breakfast'));
test('what is due', () => {
  for (const t of ["what's due", 'aaj kya banega', "what's for lunch"])
    assert.equal(u(t).type, 'due', t);
});
test('uses the second guess when the first makes no sense', () =>
  assert.equal(u('raj ma ji', 'rajma').dishes[0], 'rajma'));
test('an exact later guess beats a fuzzy first one', () =>
  assert.equal(u("let's make holi", "let's make chole").dishes[0], 'chole'));
test('unknown stays unknown', () => assert.equal(u('blue sky over there').type, 'unknown'));
test('a new dish name is offered for adding', () =>
  assert.deepEqual(u("let's make malai kofta"), { type: 'newDish', name: 'malai kofta' }));
test('a dish that is not on the list is noticed next to one that is', () => {
  for (const t of [
    'today we are making lobia and tomato aloo',
    'lobia with tomato aloo',
    'lobiya aur tomato aloo',
    "we're making lobia tomato aloo today",
    'aaj lobia aur tomato aloo ban raha hai',
    'tomato aloo and lobia',
  ]) {
    const r = u(t);
    assert.deepEqual([r.type, r.dishes, r.more], ['make', ['lobiya'], ['tomato aloo']], t);
  }
  assert.deepEqual(u('we are making gobi aloo and bhindi').more, ['bhindi']);
});
test('words around a dish are not new dishes', () => {
  for (const t of [
    'we are making lobia today',
    'lobia and rice',
    'arhar dal with roti please',
    'gobi aloo ki sabji',
    "let's make lobia masala",
    'aaj lobia ban raha hai',
    'we made rajma chawal yesterday',
    'make chole and thats all',
    "I'm making poha for breakfast",
    'arhar dal and gobi aloo for lunch today',
  ])
    assert.equal(u(t).more, undefined, t);
});
test('a new dish named on its own', () => {
  assert.deepEqual(u('tomato aloo'), { type: 'newDish', name: 'tomato aloo' });
  assert.deepEqual(u('today we are making tomato aloo'), { type: 'newDish', name: 'tomato aloo' });
});
test('questions about breakfast do not name a dish', () => {
  for (const t of [
    'breakfast',
    'nashte mein kya banega',
    'suggest breakfast',
    'breakfast today',
    'what is todays breakfast',
  ])
    assert.equal(u(t).type, 'breakfast', t);
});
test('the filling makes another dish', () => {
  assert.equal(u('bread omelette for breakfast').name, 'bread omelette');
  assert.equal(u('cheese sandwich').name, 'cheese sandwich');
  for (const [t, id] of [
    ['aloo ka paratha', 'aloo-pyaaz-paratha'],
    ['moong dal chilla', 'moong-chilla'],
    ['sandwich', 'sandwich'],
    ['gobi aloo paratha', 'aloo-gobi-paratha'],
    ['avocado toast', 'avocado-toast'],
  ])
    assert.deepEqual(u(t).dishes, [id], t);
});
