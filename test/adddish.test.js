import test from 'node:test';
import assert from 'node:assert/strict';
import { readName, readKind, readOften, readYesNo, traits, sameName } from '../src/logic/adddish.js';
import { DISHES } from '../src/logic/dishes.js';

test('name on its own', () => { for (const t of ['malai kofta', "it's called malai kofta", 'add malai kofta', 'the dish is malai kofta', 'Malai Kofta.']) assert.deepEqual(readName(t), { name: 'Malai kofta' }, t); });
test('name with the kind and rhythm in one go', () => assert.deepEqual(readName("malai kofta it's a sabji every two weeks"), { name: 'Malai kofta', role: 'sabji', every: 14 }));
test('a dish with dal in its name keeps its name', () => assert.deepEqual(readName('dal fry'), { name: 'Dal fry' }));
test('nothing usable gives no name', () => { for (const t of ['', 'add', '...']) assert.equal(readName(t).name, undefined, t); });
test('kinds', () => { for (const [t, k] of [["it's a dal", 'dal'], ['daal', 'dal'], ['sabzi', 'sabji'], ['a subji', 'sabji'], ['breakfast', 'breakfast'], ['nashta', 'breakfast'], ['sweet', 'sweet'], ['meetha', 'sweet'], ['full lunch on its own', 'full'], ['hmm', null]]) assert.equal(readKind(t), k, t); });
test('rhythms', () => {
  for (const [t, e] of [['every week', 7], ['weekly', 7], ['once a week', 7], ['every two weeks', 14], ['every 2 weeks', 14], ['every other week', 14], ['biweekly', 14], ['every three weeks', 21], ['once a month', 35], ['sometimes', 35], ['mahine mein ek baar', 35], ['har hafte', 7]]) assert.equal(readOften(t)?.every, e, t);
  assert.deepEqual(readOften('only on saturdays'), { every: 35, saturday: true }); assert.equal(readOften('only in winter').winter, true); assert.equal(readOften('hello'), null);
});
test('yes and no', () => { assert.equal(readYesNo('yes add it'), true); assert.equal(readYesNo('haan'), true); assert.equal(readYesNo('no'), false); assert.equal(readYesNo('nahi'), false); assert.equal(readYesNo('blue'), null); });
test('vegetables and similar dishes come from the name', () => { assert.deepEqual(traits('Gajar aloo'), { veg: ['gajar'], like: ['aloo'] }); assert.deepEqual(traits('Matar paneer'), { veg: ['paneer'], like: ['paneer'] }); assert.deepEqual(traits('Dal fry'), { veg: [], like: [] }); });
test('finds a dish already on the list, not merely a similar one', () => { assert.equal(sameName('chhole', DISHES).id, 'chole'); assert.equal(sameName('aalu gobhi', DISHES).id, 'gobi-aloo'); assert.equal(sameName('Matar paneer', DISHES), undefined); });
