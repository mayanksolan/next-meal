// Hindi text written in English letters, the way families text each other.
import { foodWord, letters } from './hindi.js';

// Words that are spelled differently from how the letters come out, or usually said in English.
const WORDS = new Map(
  `कुछ kuch|नहीं nahi|लाइन line|नीचे neeche|अकाउंट account|साइन sign|इन in|कॉपी copy|यह yeh|वह woh|वे woh|हाँ haan|ईमेल email|फ़ोन phone|आउट out|आप aap|आपने aapne|आपके aapke|आपका aapka|आपकी aapki|अपने apne|स्क्रीन screen|पहले pehle|पहली pehli|आज aaj|मुख्य mukhya|बात baat|वापस wapas|
रविवार raviwar|सोमवार somwar|मंगलवार mangalwar|बुधवार budhwar|गुरुवार guruwar|शुक्रवार shukrawar|शनिवार shaniwar|शुक्र shukra|जनवरी January|फ़रवरी February|मार्च March|अप्रैल April|मई May|जून June|जुलाई July|अगस्त August|सितंबर September|अक्टूबर October|नवंबर November|दिसंबर December|
बीते beete|मंगवाया mangwaya|मंगवाएंगे mangwayenge|मीठा meetha|दोपहर dopahar|बार baar|ऐप app|सेव save|सेटिंग settings|लाल laal|कैलेंडर calendar|नीला neela|अंदाज़ andaaz|साफ़ saaf|मैरून maroon|त्योहार tyohaar|माइक mic|जवाब jawab|बटन button|ब्राउज़र browser|कुक cook|कहना kehna|नाम naam|रहने rehne|हाल haal|बाद baad|हिन्दी Hindi|
इंटरनेट internet|तीन teen|गई gayi|नई nayi|रिकॉर्ड record|विंडो window|पेज page|पॉप pop|अप up|साइट site|कीबोर्ड keyboard|कॉल call|बारी baari|साथ saath|ठीक theek|माफ़ maaf|आया aaya|आएंगी aayengi|बाकी baaki|खत्म khatam|उन्हें unhe|सूची list|संदेश message|अनुमति permission|साझा share|दर्ज save|इस्तेमाल use|तय plan|सुझाव suggestion|
किस्म type|समय time|पूरा poora|पूछे poochhe|पूछें poochhein|दूसरी dusri|दूसरा dusra|शुरू shuru|चालू chalu|परिवार parivaar|मिली mili|पराठे paratha|की ki|कि ki|भाषा bhasha|तैयार taiyaar|अच्छा achha|होता hota|हटाएं hatayein|जगह jagah|शायद shayad|रात raat|हम hum|जानकारी jaankari|रद्द cancel|दोनों dono|बदलाव badlaav`
    .replace(/\n/g, '')
    .split('|')
    .map((x) => x.split(' '))
    .map(([a, b]) => [a.normalize('NFC'), b]),
);
function word(w) {
  const t = w.normalize('NFC'),
    known = WORDS.get(t) ?? foodWord(t);
  if (known) return known;
  let r = letters(t.replace(/\u093c/g, '').replace(/ँ/g, 'ं'));
  if (t.includes('फ\u093c')) r = r.replace('ph', 'f');
  if (t.includes('ज\u093c')) r = r.replace('j', 'z');
  return r
    .replace(/ae(?=n?g[aei]$)/, 'aye')
    .replace(/aen$/, 'ayein')
    .replace(/ae$/, 'aye')
    .replace(/ie$/, 'iye')
    .replace(/([^aeiou])en$/, '$1ein');
}
export const inLetters = (text) =>
  text
    .replace(/[\u0900-\u0963\u0966-\u097f]+/g, word)
    .replace(/।/g, '.')
    .replace(/([.?!…] +)([a-z])/g, (_, a, b) => a + b.toUpperCase());
