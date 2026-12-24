import { useState } from 'react';
import { useFamily } from '../state/hooks.js';
import { addPerson, removePerson, signOut } from '../state/family.js';
import { showToast } from '../state/save.js';

async function sendLink(name) {
  const url = location.origin + location.pathname, text = `Join ${name} on Next Meal. Open this and sign in with the Google account I added:`;
  try { if (navigator.share) await navigator.share({ title: 'Next Meal', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); showToast('Message copied. Paste it to your family.'); } }
  catch (e) { if (e.name !== 'AbortError') showToast(`Send them this address: ${url}`); }
}

// Who shares these meals. Anyone can add people; only the person who started the family can remove others.
export default function Family() {
  const { step, family, person } = useFamily(), [problem, setProblem] = useState(''), [asking, setAsking] = useState(null);
  if (step !== 'in') return null;
  async function add(e) {
    e.preventDefault();
    const form = e.currentTarget, email = new FormData(form).get('email'), wrong = await addPerson(email);
    setProblem(wrong);
    if (!wrong) { form.reset(); showToast(`${email.trim().toLowerCase()} added. Now send them the link.`); }
  }
  return (
    <section className="family" aria-labelledby="family">
      <h2 id="family">{family.name}</h2>
      <ul>
        {family.emails.map((email) => (
          <li key={email}>
            <span>{email}{email === person.email && ' (you)'}</span>
            {family.owner === person.email && email !== person.email && (asking === email
              ? <button className="link late" onClick={() => { setAsking(null); removePerson(email); }}>Yes, remove</button>
              : <button className="link" aria-label={`Remove ${email}`} onClick={() => setAsking(email)}>Remove</button>)}
          </li>
        ))}
      </ul>
      <form onSubmit={add} noValidate>
        <label className="field">Add someone by their Google email<input name="email" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" aria-describedby="wrong" onInput={() => setProblem('')} /></label>
        <p id="wrong" role="alert" className="problem">{problem}</p>
        <div className="pair"><button className="btn">Add</button><button className="btn line" type="button" onClick={() => sendLink(family.name)}>Send the link</button></div>
      </form>
      <button className="link" onClick={signOut}>Sign out on this phone</button>
    </section>
  );
}
