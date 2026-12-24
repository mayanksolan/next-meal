import { useState } from 'react';
import { Holes } from '../components/Small.jsx';
import { useFamily } from '../state/hooks.js';
import { join, signIn, signOut, startFamily } from '../state/family.js';

const SignIn = ({ busy }) => (
  <>
    <h1>Your family's meals, on every phone</h1>
    <p>Sign in once on this phone. Everyone in your family sees the same dishes and meals.</p>
    <div className="pair"><button className="btn" disabled={busy} onClick={signIn}>Sign in with Google</button></div>
  </>
);

function Choose({ person, families, busy }) {
  const [starting, setStarting] = useState(false);
  const submit = (e) => { e.preventDefault(); const name = new FormData(e.currentTarget).get('name').trim(); if (name) startFamily(name); };
  if (starting) {
    return (
      <form onSubmit={submit}>
        <h1>Start a family</h1>
        <p>It begins with the dishes and meals on this phone. You can add your family next.</p>
        <label className="field">Family name<input name="name" required maxLength="40" autoComplete="off" placeholder="Sharma family" /></label>
        <div className="pair"><button className="btn line" type="button" onClick={() => setStarting(false)}>Back</button><button className="btn" disabled={busy}>{busy ? 'Starting…' : 'Start'}</button></div>
      </form>
    );
  }
  return (
    <>
      <h1>{families.length ? 'Open your family' : 'Join your family, or start one'}</h1>
      {families.length > 0
        ? <div className="choices">{families.map((f) => <button key={f.id} className="btn" onClick={() => join(f.id)}>Open {f.name}</button>)}</div>
        : <p>To join, ask someone in your family to open Settings in Next Meal and add <b>{person.email}</b>. Your family will then appear here.</p>}
      <div className="pair"><button className={`btn ${families.length ? 'line' : ''}`} onClick={() => setStarting(true)}>Start a new family</button></div>
      <button className="link" onClick={signOut}>Use another Google account</button>
    </>
  );
}

// What someone sees until their family's meals are open.
export default function Welcome() {
  const f = useFamily();
  return (
    <>
      <header className="brand"><b>Next Meal</b><span>Aaj kya banega?</span></header>
      <main className="pad"><Holes />
        <div className="welcome">
          {f.step === 'signin' && <SignIn {...f} />}
          {f.step === 'choose' && <Choose {...f} />}
          {f.step === 'opening' && !f.problem && <><h1>Opening…</h1><p>The first time on a phone, this needs the internet.</p></>}
          {f.problem && <p role="alert" className="problem">{f.problem}</p>}
          {f.step === 'opening' && f.problem && <div className="pair"><button className="btn" onClick={() => location.reload()}>Try again</button></div>}
        </div>
      </main>
    </>
  );
}
