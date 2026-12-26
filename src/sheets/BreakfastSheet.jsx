import { useId, useRef } from 'react';
import SayDish from '../components/SayDish.jsx';
import { when, today } from '../logic/dates.js';
import { cap, nameOf } from '../logic/words.js';
import { readName } from '../logic/adddish.js';
import { newBreakfast, understand } from '../logic/understand.js';
import { byId } from '../logic/rules.js';
import { commit, withBreakfast } from '../logic/household.js';
import { tr } from '../logic/lang.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';

// Says what breakfast is: type it, say it, or tap one from the list.
export default function BreakfastSheet({ date, close }) {
  const s = useHousehold(),
    id = useId(),
    form = useRef(null),
    day = when(date),
    later = date > today();
  function choose(typed) {
    const [list, dish] = withBreakfast(s, typed),
      name = nameOf(byId(list, dish));
    close();
    save(
      commit(list, date, [dish], 'breakfast'),
      tr(
        `${name} ${later ? 'planned' : 'saved'} for breakfast ${day}`,
        `${day} के नाश्ते के लिए ${name} ${later ? 'तय' : 'दर्ज'}`,
      ),
    );
  }
  // "Poha", or "kal nashte mein poha banega": either way the name is what counts.
  function read(text) {
    const r = understand([text], s.dishes);
    if (r.type === 'make') return { name: nameOf(byId(s, r.dishes[0])) };
    const name = r.type === 'newBreakfast' ? r.name : (newBreakfast(text) ?? readName(text).name);
    return name ? { name: nameOf({ name: cap(name) }) } : {};
  }
  const submit = (e) => {
    e.preventDefault();
    const typed = new FormData(e.currentTarget).get('name').trim();
    if (typed) choose(typed);
  };
  return (
    <form ref={form} onSubmit={submit}>
      <h2>{tr(`Breakfast ${day}`, `${day} का नाश्ता`)}</h2>
      <div className="field">
        <label htmlFor={id}>{tr('What will it be?', 'क्या बनेगा?')}</label>
        <SayDish
          on
          read={read}
          fill={({ name }) => {
            form.current.elements.name.value = name;
          }}
          tip={tr('Type it, or tap the mic and say it.', 'लिखें, या माइक दबाकर बोलें।')}
        >
          <input id={id} name="name" required maxLength="40" autoComplete="off" />
        </SayDish>
      </div>
      <p className="group">{tr('Or tap one', 'या इनमें से चुनें')}</p>
      <div className="picks">
        {s.dishes
          .filter((d) => d.role === 'breakfast' && !d.hidden)
          .map((d) => (
            <button key={d.id} type="button" className="chip" onClick={() => choose(nameOf(d))}>
              {nameOf(d)}
            </button>
          ))}
      </div>
      <div className="foot pair">
        <button className="btn line" type="button" onClick={close}>
          {tr('Cancel', 'रहने दें')}
        </button>
        <button className="btn">{tr('Save', 'सेव करें')}</button>
      </div>
    </form>
  );
}
