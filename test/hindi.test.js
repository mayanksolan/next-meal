import test from 'node:test';
import assert from 'node:assert/strict';
import { DISHES } from '../src/logic/dishes.js';
import { inHindi, roman, romanName } from '../src/logic/hindi.js';
import { understand } from '../src/logic/understand.js';
import { readKind, readName, readOften, readYesNo } from '../src/logic/adddish.js';
const u = (...heard) => understand(heard.map(roman), DISHES);

test('every dish on the list has a Hindi name, and is found again when it is said', () => {
  for (const d of DISHES) {
    const hi = inHindi(d.name);
    assert.ok(hi, d.name);
    for (const t of [hi, `आज ${hi} बना रहे हैं`]) {
      const r = u(t);
      assert.deepEqual(
        [r.type, r.dishes, r.more],
        ['make', [d.id], undefined],
        `${t} → ${roman(t)}`,
      );
    }
  }
});
test('spellings differ from phone to phone', () => {
  for (const [t, id] of [
    ['सब्ज़ी में गोभी आलू', 'gobi-aloo'],
    ['कड़ाही पनीर', 'kadhai-paneer'],
    ['पूड़ी आलू', 'poori-aloo'],
    ['आलू परांठा', 'aloo-pyaaz-paratha'],
    ['छोले', 'chole'],
    ['बैंगन का भर्ता', 'baingan-bharta'],
    ['साग', 'saag'],
    ['अरहर की दाल', 'arhar'],
  ])
    assert.deepEqual(u(t).dishes, [id], `${t} → ${roman(t)}`);
});
test('two dishes, one of them new', () => {
  const r = u('आज हम लोबिया और टमाटर आलू बना रहे हैं');
  assert.deepEqual(
    [r.type, r.dishes, r.more, r.doing],
    ['make', ['lobiya'], ['tamatar aloo'], true],
  );
  assert.equal(inHindi('Tamatar aloo'), 'टमाटर आलू');
});
test('a new dish on its own keeps the way it was said', () => {
  const r = u('आज गलका बना रहे हैं');
  assert.deepEqual(r, { type: 'newDish', name: 'galka' });
  assert.equal(inHindi('Galka'), 'गलका');
  assert.equal(inHindi('Zzyzx'), null);
});
test('"कल" is yesterday or tomorrow, by the verb', () => {
  assert.equal(u('कल राजमा बनाया था').day, -1);
  assert.equal(u('कल राजमा बनाएंगे').day, 1);
});
test('requests in Hindi', () => {
  for (const [t, type] of [
    ['हां', 'yes'],
    ['हाँ जी', 'yes'],
    ['ठीक है', 'yes'],
    ['यही बनाएंगे', 'yes'],
    ['नहीं', 'other'],
    ['कुछ और बताओ', 'other'],
    ['नहीं कुछ और', 'other'],
    ['कुछ जल्दी बनने वाला', 'quick'],
    ['आज क्या बनेगा', 'due'],
    ['क्या बनाएं', 'due'],
    ['नाश्ते में क्या बनेगा', 'breakfast'],
    ['बचा हुआ खाना खाएंगे', 'leftovers'],
    ['कुक को बता दो', 'cook'],
    ['वापस लो', 'undo'],
    ['बंद करो', 'stop'],
    ['धन्यवाद', 'stop'],
    ['राजमा नहीं', 'reject'],
    ['राजमा कब बनाया था', 'last'],
    ['लौकी खत्म हो गई', 'finished'],
    ['नीला आसमान', 'unknown'],
  ])
    assert.equal(u(t).type, type, `${t} → ${roman(t)}`);
  assert.equal(u('दूसरी सब्ज़ी').role, 'sabji');
  assert.equal(u('दूसरी दाल').role, 'dal');
});
test('eating out and ordering in', () => {
  assert.deepEqual(u('आज रात बाहर खाएंगे'), {
    type: 'away',
    how: 'out',
    day: 0,
    meal: 'dinner',
    past: false,
  });
  assert.deepEqual(u('कल बाहर से खाना मंगवाया था'), {
    type: 'away',
    how: 'order',
    day: -1,
    meal: undefined,
    past: true,
  });
  assert.notEqual(u('बाहर नहीं खाएंगे').type, 'away');
  assert.equal(u('नहीं बाहर खाएंगे').type, 'away');
});
test('meals', () => {
  assert.equal(u('नाश्ते में गोभी पराठा').meal, 'breakfast');
  assert.equal(u('रात के खाने में गोभी पराठा').meal, 'dinner');
  assert.equal(u('दोपहर में राजमा').meal, 'lunch');
});
test('vegetables', () => {
  assert.deepEqual(u('हम लौकी और पालक लाए हैं'), { type: 'bought', veg: ['lauki', 'palak'] });
  assert.deepEqual(u('आज भिंडी लाए हैं'), { type: 'unknownVeg', name: 'bhindi' });
  assert.equal(u('घर में पनीर है').type, 'bought');
});
test('answers while adding a dish', () => {
  assert.deepEqual(readName(roman('इसका नाम मलाई कोफ्ता है')), { name: 'Malai kofta' });
  assert.equal(romanName('टिंडा'), 'tinda');
  for (const [t, k] of [
    ['सब्ज़ी है', 'sabji'],
    ['दाल', 'dal'],
    ['नाश्ता', 'breakfast'],
    ['मीठा', 'sweet'],
    ['पूरा खाना', 'full'],
  ])
    assert.equal(readKind(roman(t)), k, t);
  for (const [t, e] of [
    ['हर हफ्ते', 7],
    ['हफ्ते में एक बार', 7],
    ['दो हफ्ते में', 14],
    ['हर २ हफ़्ते', 14],
    ['पंद्रह दिन में', 14],
    ['तीन हफ्ते में', 21],
    ['महीने में एक बार', 35],
    ['कभी-कभी', 35],
  ])
    assert.equal(readOften(roman(t))?.every, e, `${t} → ${roman(t)}`);
  assert.equal(readOften(roman('सिर्फ शनिवार को')).saturday, true);
  assert.equal(readOften(roman('सिर्फ सर्दियों में')).winter, true);
  assert.equal(readYesNo(roman('हां जोड़ दो')), true);
  assert.equal(readYesNo(roman('नहीं भिगोया')), false);
  assert.equal(roman('नाम बदलो'), 'change name');
  assert.equal(roman('नई डिश जोड़ो'), 'add dish');
});
test('English is left alone', () => assert.equal(roman("let's make rajma"), "let's make rajma"));
test('Hindi and English mixed, in either script', () => {
  for (const [t, type, more] of [
    ['टुडे वी आर मेकिंग राजमा', 'make', { dishes: ['rajma'], doing: true }],
    ['today हम rajma बना रहे हैं', 'make', { dishes: ['rajma'], doing: true }],
    ['kal rajma banayenge', 'make', { dishes: ['rajma'], day: 1 }],
    ['kal rajma banaya tha', 'make', { dishes: ['rajma'], day: -1 }],
    [
      'aaj lobia aur tomato aloo bana rahe hain',
      'make',
      { dishes: ['lobiya'], more: ['tomato aloo'] },
    ],
    ['aaj raat bahar khayenge', 'away', { how: 'out', meal: 'dinner' }],
    ['aaj bahar se mangwaya hai', 'away', { how: 'order' }],
    ['dusri sabji batao', 'other', { role: 'sabji' }],
    ['kuch aur', 'other'],
    ['haan theek hai', 'yes'],
    ['nahi', 'other'],
    ['aaj kya banega', 'due'],
    ['hum bhindi laye hain', 'unknownVeg', { name: 'bhindi' }],
  ]) {
    const r = u(t);
    assert.equal(r.type, type, `${t} → ${roman(t)}`);
    for (const k in more) assert.deepEqual(r[k], more[k], `${t} → ${roman(t)}: ${k}`);
  }
});

test('“ki” in a dish’s name is not heard as “khaya” or “kya”', () => {
  for (const t of ['aloo ki sabji', 'moong ki dal', 'makke ki roti']) assert.equal(roman(t), t);
  assert.equal(roman('aaj aloo ki sabji banayenge'), 'today make aloo ki sabji');
  assert.equal(roman('kal gobi ki sabji khayi thi'), 'yesterday gobi ki sabji khaya');
});
