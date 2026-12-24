// The language this phone speaks and shows. Every text sits next to its Hindi: tr('Save', 'सेव करें').
let lang = 'en';
export const useWords = (l) => { lang = l === 'hi' ? 'hi' : 'en'; };
export const hindi = () => lang === 'hi';
export const tr = (en, hi) => (lang === 'hi' ? hi : en);
