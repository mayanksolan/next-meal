import { byId } from '../logic/rules.js';
import { traits } from '../logic/adddish.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

const KINDS = { dal: 'Dal', sabji: 'Sabji', full: 'Full lunch on its own', breakfast: 'Breakfast', sweet: 'Sweet' };
const OFTEN = { 7: 'Every week', 14: 'Every 2 weeks', 21: 'Every 3 weeks', 35: 'About once a month' };
const TICKS = { saturday: 'Suggest only on Saturdays (dal)', winter: 'Winter only', soak: 'Needs soaking overnight', alsoLunch: 'Sometimes for lunch too (breakfast)', quick: 'Quick to make' };
const options = (o) => Object.entries(o).map(([value, label]) => <option key={value} value={value}>{label}</option>);

// Adds a dish or changes one. `draft` is what the conversation already found out.
export default function DishSheet({ id, draft = {}, close }) {
  const s = useHousehold(), known = Object.fromEntries(Object.entries(draft).filter(([, v]) => v)), dish = byId(s, id) ?? { name: '', role: 'sabji', every: 7, ...known };
  const change = (dishes, message) => { close(); save({ ...s, dishes }, message); };

  function submit(e) {
    e.preventDefault();
    const v = new FormData(e.currentTarget), name = v.get('name').trim(), role = v.get('role'), box = e.currentTarget.elements.name;
    if (!name) return;
    const same = s.dishes.find((d) => d.id !== id && d.name.toLowerCase() === name.toLowerCase());
    if (same?.hidden) return change(s.dishes.map((d) => (d === same ? { ...d, hidden: false } : d)), `${same.name} is back on your list`);
    if (same) { box.setCustomValidity(`${same.name} is already on your list.`); box.reportValidity(); return; }
    const next = { name, role, every: Number(v.get('every')), saturday: v.has('saturday') && role === 'dal', winter: v.has('winter'), soak: v.has('soak'), alsoLunch: v.has('alsoLunch') && role === 'breakfast', quick: v.has('quick') };
    const added = () => ({ id: 'own-' + Date.now().toString(36), aka: [], ...traits(name), ...next });
    change(id ? s.dishes.map((d) => (d.id === id ? { ...d, ...next } : d)) : [...s.dishes, added()], `${name} saved`);
  }
  const remove = () => change(s.dishes.map((d) => (d.id === id ? { ...d, hidden: true } : d)), `${dish.name} removed. Its history is kept.`);

  return (
    <form onSubmit={submit}>
      <h2>{id ? 'Change dish' : 'Add a dish'}</h2>
      <label className="field">Name<input name="name" required maxLength="40" autoComplete="off" defaultValue={dish.name} onInput={(e) => e.target.setCustomValidity('')} /></label>
      <label className="field">Kind<select name="role" defaultValue={dish.role}>{options(KINDS)}</select></label>
      <label className="field">How often<select name="every" defaultValue={OFTEN[dish.every] ? dish.every : 14}>{options(OFTEN)}</select></label>
      {Object.entries(TICKS).map(([name, label]) => <label key={name} className="pick"><input type="checkbox" name={name} defaultChecked={Boolean(dish[name])} />{label}</label>)}
      <div className="foot">
        <div className="pair"><button className="btn line" type="button" onClick={close}>Cancel</button><button className="btn">Save</button></div>
        {id && <button className="link" type="button" onClick={remove}>Remove this dish</button>}
      </div>
    </form>
  );
}
