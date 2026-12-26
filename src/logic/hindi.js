// Hindi script in and out. A Hindi phone hears "लोबिया बना रहे हैं"; `roman` turns that into the plain
// words the rest of the app understands ("making lobiya"). `inHindi` writes a dish name in Hindi.

import { sound } from './understand.js';

// Food words: the way the family's list spells them, then Hindi. The first Hindi spelling is the one shown.
const FOOD = `aloo आलू,आलु|pyaaz प्याज़|tamatar टमाटर|matar मटर|paneer पनीर|gobi गोभी,गोबी|bhindi भिंडी|palak पालक|methi मेथी|baingan बैंगन|lauki लौकी|ghiya घिया|tori तोरी,तोरई|karela करेला|kaddu कद्दू|
mushroom मशरूम|beans बीन्स,बींस|gajar गाजर|mooli मूली|arbi अरबी|chana चना|chane चने|chole छोले|kabuli काबुली|dal दाल|masoor मसूर|moong मूंग|urad उड़द|arhar अरहर|toor तूर,तुअर|rajma राजमा|lobiya लोबिया|kadhi कढ़ी,कड़ी|makhani मखनी|
paratha पराठा,परांठा,पराठे,परांठे|halwa हलवा,हलुआ|kofta कोफ्ता,कोफ्ते|curry करी|sabji सब्ज़ी|pulao पुलाव|biryani बिरयानी|khichdi खिचड़ी|kheer खीर|dosa डोसा|idli इडली|sambar सांभर|roti रोटी|chawal चावल|raita रायता|dahi दही|
shimla शिमला|mirch मिर्च|bharta भरता,भर्ता|kadhai कढ़ाई,कड़ाही,कढ़ाही,कड़ाई|bhurji भुर्जी|shahi शाही|saag साग|sarson सरसों|makke मक्के,मक्की|chilla चीला,चिल्ला|toast टोस्ट|upma उपमा|poha पोहा|jawein जवें,जवे|veg वेज|sandwich सैंडविच|
bread ब्रेड|pakoda पकौड़ा,पकोड़ा,पकौड़े,पकोड़े|sooji सूजी|poori पूरी,पूड़ी|avocado एवोकाडो|kaale काले|kaali काली|kali काली|kala काला|green हरी|hari हरी|sab सब|mix मिक्स|mixed मिक्स|malai मलाई|masala मसाला|tadka तड़का|fry फ्राई|
jeera जीरा|bhujia भुजिया|chutney चटनी|tinda टिंडा,टिंडे|parwal परवल|kathal कटहल|kela केला|besan बेसन|gatte गट्टे|soya सोया|cheese चीज़|pasta पास्ता|noodles नूडल्स|maggi मैगी|oats ओट्स|daliya दलिया|uttapam उत्तपम|vada वड़ा|pav पाव|bhaji भाजी|
seviyan सेवइयां|egg अंडा|anda अंडा|chicken चिकन|ka का|ki की|ke के|aur और|chapati चपाती|patta पत्ता|shahi शाही|dum दम|navratan नवरत्न|panchmel पंचमेल|sabut साबुत|chhilka छिलका|wali वाली|wala वाला`;
// English food words are shown in Hindi, but never written into the list from Hindi.
const ENGLISH = `tomato टमाटर|potato आलू|onion प्याज़|peas मटर|cauliflower गोभी|cabbage पत्ता गोभी|capsicum शिमला मिर्च|spinach पालक|okra भिंडी|carrot गाजर|rice चावल|mixed मिक्स|lobia लोबिया|kadi कढ़ी|gobhi गोभी|daal दाल|sabzi सब्ज़ी|pyaz प्याज़|aalu आलू|puri पूरी|suji सूजी|with और|and और`;
const pairs = (t) =>
  t
    .replace(/\n/g, '')
    .split('|')
    .map((x) => {
      const [, a, b] = x.match(/^(\S+) (.+)$/);
      return [a, b.split(',')];
    });
// Dots under letters and the two nasal marks are written differently from phone to phone.
const plain = (t) =>
  t
    .normalize('NFC')
    .replace(/[\u093c\u200b-\u200d]/g, '')
    .replace(/ँ/g, 'ं')
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x966);
const SHOWN = new Map(),
  HEARD = new Map();
for (const [a, bs] of pairs(ENGLISH)) SHOWN.set(a, bs[0]);
for (const [a, bs] of pairs(FOOD)) {
  SHOWN.set(a, bs[0]);
  for (const b of bs) if (!HEARD.has(plain(b))) HEARD.set(plain(b), a);
}
const NAMES = {
  'saag with makke ki roti': 'साग और मक्के की रोटी',
  'green moong': 'हरी मूंग',
  'kaale chane': 'काले चने',
};

export const foodWord = (w) => HEARD.get(plain(w));

export const isHindi = (t) => /[\u0900-\u097f]/.test(t);

// ---- Letters ----
const C = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'n',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'n',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  ळ: 'l',
};
const V = {
  अ: 'a',
  आ: 'a',
  इ: 'i',
  ई: 'i',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  ऑ: 'o',
  ऍ: 'e',
};
const M = {
  'ा': 'a',
  'ि': 'i',
  'ी': 'i',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  'ॉ': 'o',
  'ॅ': 'e',
  '्': '',
};
export function letters(word) {
  const us = []; // each a consonant with its vowel; 'A' is the vowel that is said but not written
  for (const ch of word) {
    if (C[ch]) us.push({ c: C[ch], v: 'A' });
    else if (V[ch]) us.push({ c: '', v: V[ch] });
    else if (ch in M) {
      if (us.length) us.at(-1).v = M[ch];
    } else if (ch === 'ं') {
      if (us.length) us.at(-1).v += 'n';
    } else if (/[a-z0-9]/i.test(ch)) us.push({ c: ch, v: '' });
  }
  if (us.length > 1 && us.at(-1).v === 'A') us.at(-1).v = '';
  for (let i = us.length - 2; i > 0; i--)
    if (us[i].v === 'A' && us[i].c && us[i - 1].v && us[i + 1].c && us[i + 1].v) us[i].v = '';
  return us.map((u) => u.c + u.v.replace('A', 'a')).join('');
}
// Words heard in Hindi in this visit, so that a new dish can be shown the way it was said.
const learned = new Map();
function word(w) {
  const p = plain(w);
  if (!isHindi(p)) return p;
  const r = HEARD.get(p) ?? letters(p);
  if (!SHOWN.has(r)) learned.set(r, w);
  return r;
}
const split = (t) =>
  t.split(/[^\u0900-\u0963\u0966-\u097fa-zA-Z0-9\u200b-\u200d'’]+/).filter(Boolean);
export const romanName = (t) => split(t).map(word).join(' ');

// A dish name in Hindi, or null when a word in it is not known.
export function inHindi(name) {
  if (isHindi(name)) return name;
  const t = name.toLowerCase(),
    out = t.split(/\s+/).map((w) => SHOWN.get(w) ?? learned.get(w));
  return NAMES[t] ?? (out.every(Boolean) ? out.join(' ') : null);
}

// ---- Sentences ----
// Hindi said around the dishes, longest first, and the plain word it stands for ('' leaves it out).
const SAID = Object.entries({
  'something else': 'कुछ और,कोई और,और कुछ,कुछ दूसरा,कुछ अलग',
  undo: 'वापस लो,वापस ले लो,वापस करो,वापस कर दो,अनडू,गलत हो गया',
  stop: 'रहने दो,बंद करो,बंद कर दो,बस करो,रुको,रुक जाओ,धन्यवाद,शुक्रिया',
  cancel: 'कैंसिल,कैंसल,रद्द,रद्द करो,रद्द कर दो,छोड़ो,छोड़ दो',
  leftovers: 'बचा हुआ,बचा खुचा,बची हुई,बचे हुए,बचा खाना,बासी',
  when: 'कब',
  last: 'पिछली,आखिरी',
  time: 'बार',
  khatam: 'खत्म,खतम',
  'at home': 'घर में,घर पर',
  tell: 'बताओ,बता दो,बताना,बताइए,बोलो,बोल दो',
  cook: 'कुक,रसोइया,रसोइए,भैया,दीदी',
  bought:
    'खरीदा,खरीदी,खरीदे,खरीद लिया,खरीद ली,लाए,लाये,लाया,लाई,लायी,ले आए,ले आये,ले आया,ले आई,आ गई,आ गया',
  making: 'बना रहे,बना रहा,बना रही,बन रहा,बन रही,बन रहे,पका रहे,पका रही,पका रहा',
  make: 'बना लो,बना दो,बना लें,बना लेते,बना लेंगे,बना सकते,बनाओ,बनाना,बनानी,बनाने,बनाएं,बनायें,बनाएंगे,बनायेंगे,बनाऊंगी,बनाऊंगा,बनाते,बनाती,बनेगा,बनेगी,बनेंगे,बना दीजिए,बनाइए,पकाओ,पकाएंगे',
  made: 'बनाया,बनाई,बनायी,बनाए,बनाये,बना,बनी,बने,बना लिया,बना ली,बना लिए,पकाया,पकाई',
  order:
    'ऑर्डर,आर्डर,मंगवाएंगे,मंगाएंगे,मंगवायेंगे,मंगायेंगे,मंगवा रहे,मंगा रहे,मंगवाना,मंगाना,मंगवाओ,मंगाओ,मंगवा लो,मंगा लो,मंगवा लेते,मंगा लेते',
  mangwaya: 'मंगवाया,मंगाया,मंगवा लिया,मंगा लिया,ऑर्डर किया,आर्डर किया,ऑर्डर कर दिया',
  swiggy: 'स्विगी',
  zomato: 'जोमैटो,ज़ोमैटो',
  bahar: 'बाहर',
  restaurant: 'होटल,रेस्टोरेंट,रेस्टोरेन्ट,रेस्तरां,ढाबा,ढाबे',
  khaya: 'खाया,खाई,खायी,खा लिया,खाकर',
  went: 'गए,गये',
  quick: 'जल्दी,झटपट,आसान,फटाफट',
  different: 'दूसरा,दूसरी,दूसरे,अलग,बदलो,बदल दो,बदलना,अगला,अगली',
  breakfast: 'नाश्ता,नाश्ते,ब्रेकफास्ट',
  morning: 'सुबह',
  lunch: 'दोपहर,लंच',
  dinner: 'रात,डिनर,शाम',
  with: 'के साथ,साथ,साथ में',
  'full lunch': 'पूरा,अकेले,अकेला,अपने आप में,पूरा खाना,पूरा लंच,पूरा भोजन,अपने आप में पूरा',
  sweet: 'मीठा,मीठी,मिठाई',
  dal: 'दाल',
  sabji: 'सब्जी,सब्जियां,भाजी',
  today: 'आज',
  kal: 'कल',
  kya: 'क्या',
  suggest: 'सुझाव,सुझाओ',
  this: 'यही,यह वाला,ये वाला',
  no: 'नहीं,नही,ना,मत,नो',
  yes: 'हां,हा,जी,हां जी,ठीक,ठीक है,सही,सही है,बिल्कुल,बढ़िया,अच्छा,ओके,यस,कर दो,जोड़ दो,जोड़ो,सेव करो,सेव कर दो,भिगोया,भिगोए,भिगोई,भिगो दिया,भिगो दिए,भीगा,भीगे,भीगी,भीगा हुआ,भीगे हुए,भीगी हुई',
  week: 'हफ्ता,हफ्ते,हफ्तों,सप्ताह',
  month: 'महीना,महीने,महीनों',
  saturday: 'शनिवार',
  winter: 'सर्दी,सर्दियों,ठंड',
  two: 'दो',
  three: 'तीन',
  'two week': 'पंद्रह दिन,पंद्रह दिनों,15 दिन,15 दिनों',
  sometimes: 'कभी कभी,कभी कभार',
  'change name': 'नाम बदलो,नाम बदल दो,नाम बदलना,नाम गलत',
  'add dish': 'डिश जोड़ो,डिश जोड़ दो,नई डिश,नई डिश जोड़ो,नई डिश जोड़ दो,एक और डिश जोड़ो,एक और डिश',
  // The verb endings say whether "कल" is yesterday.
  past: 'था,थी,थे',
  '': 'है,हैं,हूं,हो,हम,हमने,हमको,हमें,मैं,मैंने,मुझे,ने,को,से,में,पर,तो,ही,भी,बस,यह,ये,वो,वह,के लिए,खाना,खाने,खाएंगे,खायेंगे,इसका,इसे,उसका,नाम,डिश,रहा,रही,रहे,लिया,दिया,दी,गया,गई,एक,हर,आप,अब,अभी,कुछ,वाला खाना,आया',
})
  .flatMap(([to, all]) => all.split(',').map((p) => [plain(p).split(' '), to]))
  .sort((a, b) => b[0].length - a[0].length);
// English words as a phone set to Hindi writes them: "टुडे वी आर मेकिंग राजमा".
const MIXED = Object.entries({
  today: 'टुडे',
  tomorrow: 'टुमारो,टुमॉरो',
  yesterday: 'यस्टरडे,येस्टरडे',
  making: 'मेकिंग,कुकिंग',
  make: 'मेक',
  made: 'मेड,कुक्ड',
  aur: 'एंड,ऐंड',
  with: 'विद',
  yes: 'येस,श्योर',
  different: 'डिफरेंट,अनदर,चेंज',
  'something else': 'समथिंग एल्स',
  leftovers: 'लेफ्टओवर,लेफ्टओवर्स',
  quick: 'क्विक',
  week: 'वीक,वीक्स,वीकली,एवरी वीक',
  month: 'मंथ,मंथली',
  saturday: 'सैटरडे',
  winter: 'विंटर',
  two: 'टू',
  three: 'थ्री',
  stop: 'स्टॉप',
  bought: 'बॉट',
  sweet: 'स्वीट',
  'eating out': 'ईटिंग आउट',
  'full lunch': 'फुल मील,फुल लंच',
  '': 'वी,आर,इज,द,फॉर,इट,प्लीज,इन,ऑन,लेट्स',
}).flatMap(([to, all]) => all.split(',').map((p) => [plain(p).split(' '), to]));
SAID.push(...MIXED);
SAID.sort((a, b) => b[0].length - a[0].length);

// Hindi typed or heard in English letters: "kal rajma banayenge". Compared by sound, and only when a
// word shows the sentence is Hindi, because "do", "to" and "the" are English words too.
const LATIN = SAID.filter(([p]) => p.every(isHindi) && p.join() !== 'थे').map(([p, to]) => [
  p.map((w) => sound(letters(w))),
  to,
]);
for (const w of ['me', 'mai', 'hum', 'humne', 'humko']) LATIN.push([[sound(w)], '']);
const MARKS = new Set(
  'hai hain aaj kal nahi nahin haan banaya banayi banaye banayenge banaenge banao banana banaya bana rahe raha rahi kya aur mein hum humne dusri doosri dusra doosra kuch hafte hafta mahine khayenge khaenge khaya mangwaya mangaya mangwayenge mangayenge laye banega banegi saath bhigoya'
    .split(' ')
    .map(sound),
);

// The "ki" in "aloo ki sabji" sounds like "kya" and "khaya", but it is part of a dish's name.
const heard = (w) => (w.toLowerCase() === 'ki' ? 'KI' : sound(w));

const VERBS = ['bought', 'making', 'make', 'made'];

export function roman(text) {
  const ws = split(text),
    script = isHindi(text);
  if (!script && !(ws.length > 1 && ws.some((w) => MARKS.has(heard(w))))) return text;
  const ps = ws.map((w) => (script ? plain(w).toLowerCase() : heard(w))),
    list = script ? SAID : LATIN;
  let out = [],
    past = false;
  for (let i = 0; i < ws.length;) {
    const hit = list.find(([p]) => p.every((w, k) => w === ps[i + k]));
    if (!hit) {
      out.push(word(ws[i++]).toLowerCase());
      continue;
    }
    if (hit[1] === 'past') past = true;
    else if (hit[1]) out.push(hit[1]);
    i += hit[0].length;
  }
  past ||= out.some((w) => ['made', 'khaya', 'mangwaya', 'went', 'bought'].includes(w));
  out = out.map((w) => (w === 'kal' ? (past ? 'yesterday' : 'tomorrow') : w));
  const no = out.indexOf('no');
  if (no >= 0) out = out.filter((w) => w !== 'yes');
  // "बाहर नहीं" is not eating out; "नहीं, बाहर" is.
  if (no > 0 && out.slice(0, no).some((w) => w === 'bahar' || w === 'order'))
    out[out.indexOf('no')] = 'not';
  // Hindi puts the verb last. The rest of the app expects it before the dish.
  const verb = out.find((w) => VERBS.includes(w)),
    first = (w) => ['today', 'tomorrow', 'yesterday', 'no', 'yes'].includes(w),
    rest = out.filter((w) => !VERBS.includes(w));
  return (verb ? [...rest.filter(first), verb, ...rest.filter((w) => !first(w))] : out).join(' ');
}
