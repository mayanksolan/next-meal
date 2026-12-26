import { useId, useRef } from 'react';
import SayDish from '../components/SayDish.jsx';
import { byId } from '../logic/rules.js';
import { without } from '../logic/household.js';
import { sameName, traits } from '../logic/adddish.js';
import { tr } from '../logic/lang.js';
import { cap, nameOf } from '../logic/words.js';
import { isHindi, romanName } from '../logic/hindi.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

const kinds = () => ({
  dal: tr('Dal', 'दाल'),
  sabji: tr('Sabji', 'सब्ज़ी'),
  full: tr('Full lunch on its own', 'अपने आप में पूरा खाना'),
  breakfast: tr('Breakfast', 'नाश्ता'),
  sweet: tr('Sweet', 'मीठा'),
});
const rhythms = () => ({
  7: tr('Every week', 'हर हफ़्ते'),
  14: tr('Every 2 weeks', 'दो हफ़्ते में एक बार'),
  21: tr('Every 3 weeks', 'तीन हफ़्ते में एक बार'),
  35: tr('About once a month', 'महीने में एक बार'),
});
const ticks = () => ({
  saturday: tr('Suggest only on Saturdays (dal)', 'सिर्फ़ शनिवार को सुझाएं (दाल)'),
  winter: tr('Winter only', 'सिर्फ़ सर्दियों में'),
  soak: tr('Needs soaking overnight', 'रात भर भिगोना होता है'),
  alsoLunch: tr('Sometimes for lunch too (breakfast)', 'कभी दोपहर में भी (नाश्ता)'),
  quick: tr('Quick to make', 'जल्दी बन जाती है'),
});
const options = (o) =>
  Object.entries(o).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

// Adds a dish or changes one. `draft` is what the conversation already found out.
export default function DishSheet({ id, draft = {}, close }) {
  const s = useHousehold(),
    known = Object.fromEntries(Object.entries(draft).filter(([, v]) => v)),
    dish = byId(s, id) ?? { name: '', role: 'sabji', every: 7, ...known };
  const shownName = dish.name && nameOf(dish),
    OFTEN = rhythms(),
    form = useRef(null),
    nameId = useId();
  const change = (dishes, message) => {
    close();
    save({ ...s, dishes }, message);
  };

  function submit(e) {
    e.preventDefault();
    const v = new FormData(e.currentTarget),
      typed = v.get('name').trim(),
      role = v.get('role'),
      box = e.currentTarget.elements.name;
    if (!typed) return;
    // A name typed in Hindi keeps its Hindi, and gets a plain spelling for the English phones.
    const kept = typed === shownName,
      name = kept ? dish.name : isHindi(typed) ? cap(romanName(typed)) : typed,
      hi = kept ? dish.hi : isHindi(typed) ? typed : undefined;
    if (!name) return;
    const same = id
      ? s.dishes.find((d) => d.id !== id && d.name.toLowerCase() === name.toLowerCase())
      : sameName(name, s.dishes);
    if (same?.hidden)
      return change(
        s.dishes.map((d) => (d === same ? { ...d, hidden: false } : d)),
        tr(`${same.name} is back on your list`, `${nameOf(same)} फिर से सूची में है`),
      );
    if (same) {
      box.setCustomValidity(
        tr(`${same.name} is already on your list.`, `${nameOf(same)} पहले से सूची में है।`),
      );
      box.reportValidity();
      return;
    }
    const next = {
      name,
      ...(hi && { hi }),
      role,
      every: Number(v.get('every')),
      saturday: v.has('saturday') && role === 'dal',
      winter: v.has('winter'),
      soak: v.has('soak'),
      alsoLunch: v.has('alsoLunch') && role === 'breakfast',
      quick: v.has('quick'),
    };
    const added = () => ({
      id: 'own-' + Date.now().toString(36),
      aka: [],
      ...traits(name),
      ...next,
    });
    change(
      id
        ? s.dishes.map((d) => (d.id === id ? { ...without(d, 'hi'), ...next } : d))
        : [...s.dishes, added()],
      tr(`${name} saved`, `${typed} सेव हो गई`),
    );
  }
  // Puts what was said into the form. Whatever was not mentioned stays as it is.
  function fill({ name, role, every, saturday, winter }) {
    const f = form.current.elements;
    if (name) {
      const shown = nameOf({ name });
      f.name.value = isHindi(shown) ? shown : name;
      f.name.setCustomValidity('');
    }
    if (role) f.role.value = role;
    if (every) {
      f.every.value = every;
      f.saturday.checked = Boolean(saturday);
      f.winter.checked = Boolean(winter);
    }
  }
  const remove = () =>
    change(
      s.dishes.map((d) => (d.id === id ? { ...d, hidden: true } : d)),
      tr(
        `${dish.name} removed. Its history is kept.`,
        `${nameOf(dish)} हटा दी। पुराना रिकॉर्ड रहेगा।`,
      ),
    );

  return (
    <form ref={form} onSubmit={submit}>
      <h2>{id ? tr('Change dish', 'डिश बदलें') : tr('Add a dish', 'डिश जोड़ें')}</h2>
      <div className="field">
        <label htmlFor={nameId}>{tr('Name', 'नाम')}</label>
        <SayDish on={!id} fill={fill}>
          <input
            id={nameId}
            name="name"
            required
            maxLength="40"
            autoComplete="off"
            defaultValue={shownName}
            onInput={(e) => e.target.setCustomValidity('')}
          />
        </SayDish>
      </div>
      <label className="field">
        {tr('Kind', 'किस्म')}
        <select name="role" defaultValue={dish.role}>
          {options(kinds())}
        </select>
      </label>
      <label className="field">
        {tr('How often', 'कितने दिन में')}
        <select name="every" defaultValue={OFTEN[dish.every] ? dish.every : 14}>
          {options(OFTEN)}
        </select>
      </label>
      {Object.entries(ticks()).map(([name, label]) => (
        <label key={name} className="pick">
          <input type="checkbox" name={name} defaultChecked={Boolean(dish[name])} />
          {label}
        </label>
      ))}
      <div className="foot">
        <div className="pair">
          <button className="btn line" type="button" onClick={close}>
            {tr('Cancel', 'रहने दें')}
          </button>
          <button className="btn">{tr('Save', 'सेव करें')}</button>
        </div>
        {id && (
          <button className="link" type="button" onClick={remove}>
            {tr('Remove this dish', 'यह डिश हटाएं')}
          </button>
        )}
      </div>
    </form>
  );
}
