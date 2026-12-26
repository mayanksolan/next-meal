import { useState } from 'react';
import { useFamily } from '../state/hooks.js';
import { addPerson, removePerson, signOut } from '../state/family.js';
import { showToast } from '../state/save.js';
import { tr } from '../logic/lang.js';

async function sendLink(name) {
  const url = location.origin + location.pathname,
    text = tr(
      `Join ${name} on Next Meal. Open this and sign in with the Google account I added:`,
      `Next Meal पर ${name} में जुड़ें। इसे खोलकर उसी Google अकाउंट से साइन इन करें जो मैंने जोड़ा है:`,
    );
  try {
    if (navigator.share) await navigator.share({ title: 'Next Meal', text, url });
    else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      showToast(tr('Message copied. Paste it to your family.', 'संदेश कॉपी हो गया। परिवार को भेज दें।'));
    }
  } catch (e) {
    if (e.name !== 'AbortError')
      showToast(tr(`Send them this address: ${url}`, `उन्हें यह पता भेजें: ${url}`));
  }
}

// Who shares these meals. Anyone can add people; only the person who started the family can remove others.
export default function Family() {
  const { step, family, person } = useFamily(),
    [problem, setProblem] = useState(''),
    [asking, setAsking] = useState(null);
  if (step !== 'in') return null;
  // Both buttons add the email that is typed. Sending the link without adding it would leave that person out.
  async function add(form) {
    const wrong = await addPerson(new FormData(form).get('email'));
    setProblem(wrong);
    if (!wrong) form.reset();
    return !wrong;
  }
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget,
      email = new FormData(form).get('email').trim().toLowerCase();
    if (await add(form))
      showToast(tr(`${email} added. Now send them the link.`, `${email} जुड़ गए। अब उन्हें लिंक भेजें।`));
  }
  async function send(e) {
    const { form } = e.currentTarget,
      email = new FormData(form).get('email').trim().toLowerCase();
    if (family.emails.includes(email)) form.reset();
    else if (email && !(await add(form))) return;
    sendLink(family.name);
  }
  return (
    <section className="family" aria-labelledby="family">
      <h2 id="family">{family.name}</h2>
      <ul>
        {family.emails.map((email) => (
          <li key={email}>
            <span>
              {email}
              {email === person.email && tr(' (you)', ' (आप)')}
            </span>
            {family.owner === person.email &&
              email !== person.email &&
              (asking === email ? (
                <button
                  className="link late"
                  onClick={() => {
                    setAsking(null);
                    removePerson(email);
                  }}
                >
                  {tr('Yes, remove', 'हाँ, हटाएं')}
                </button>
              ) : (
                <button
                  className="link"
                  aria-label={tr(`Remove ${email}`, `${email} को हटाएं`)}
                  onClick={() => setAsking(email)}
                >
                  {tr('Remove', 'हटाएं')}
                </button>
              ))}
          </li>
        ))}
      </ul>
      <form onSubmit={submit} noValidate>
        <label className="field">
          {tr('Add someone by their Google email', 'किसी को उनके Google ईमेल से जोड़ें')}
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            aria-describedby="wrong"
            onInput={() => setProblem('')}
          />
        </label>
        <p id="wrong" role="alert" className="problem">
          {problem}
        </p>
        <div className="pair">
          <button className="btn">{tr('Add', 'जोड़ें')}</button>
          <button className="btn line" type="button" onClick={send}>
            {tr('Send the link', 'लिंक भेजें')}
          </button>
        </div>
      </form>
      <button className="link" onClick={signOut}>
        {tr('Sign out on this phone', 'इस फ़ोन पर साइन आउट करें')}
      </button>
    </section>
  );
}
