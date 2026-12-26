import { useState } from 'react';
import { Holes } from '../components/Small.jsx';
import { useFamily } from '../state/hooks.js';
import { tr } from '../logic/lang.js';
import { chooseLanguage } from '../state/language.js';
import { join, signIn, signOut, startFamily } from '../state/family.js';

const SignIn = ({ busy }) => (
  <>
    <h1>{tr("Your family's meals, on every phone", 'परिवार का खाना, हर फ़ोन पर')}</h1>
    <p>
      {tr(
        'Sign in once on this phone. Everyone in your family sees the same dishes and meals.',
        'इस फ़ोन पर एक बार साइन इन करें। परिवार में सबको एक जैसी डिश और खाना दिखेगा।',
      )}
    </p>
    <div className="pair">
      <button className="btn" disabled={busy} onClick={signIn}>
        {tr('Sign in with Google', 'Google से साइन इन करें')}
      </button>
    </div>
    <button className="link" onClick={() => chooseLanguage(null)}>
      {tr('Change language', 'भाषा बदलें')}
    </button>
  </>
);

function Choose({ person, families, busy }) {
  const [starting, setStarting] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('name').trim();
    if (name) startFamily(name);
  };
  if (starting) {
    return (
      <form onSubmit={submit}>
        <h1>{tr('Start a family', 'परिवार शुरू करें')}</h1>
        <p>
          {tr(
            'It begins with the dishes and meals on this phone. You can add your family next.',
            'यह इस फ़ोन की डिश और खाने से शुरू होगा। इसके बाद परिवार को जोड़ सकते हैं।',
          )}
        </p>
        <label className="field">
          {tr('Family name', 'परिवार का नाम')}
          <input
            name="name"
            required
            maxLength="40"
            autoComplete="off"
            placeholder={tr('Sharma family', 'शर्मा परिवार')}
          />
        </label>
        <div className="pair">
          <button className="btn line" type="button" onClick={() => setStarting(false)}>
            {tr('Back', 'वापस')}
          </button>
          <button className="btn" disabled={busy}>
            {busy ? tr('Starting…', 'शुरू हो रहा है…') : tr('Start', 'शुरू करें')}
          </button>
        </div>
      </form>
    );
  }
  return (
    <>
      <h1>
        {families.length
          ? tr('Open your family', 'अपना परिवार खोलें')
          : tr('Join your family, or start one', 'परिवार से जुड़ें, या नया शुरू करें')}
      </h1>
      {families.length > 0 ? (
        <div className="choices">
          {families.map((f) => (
            <button key={f.id} className="btn" onClick={() => join(f.id)}>
              {tr(`Open ${f.name}`, `${f.name} खोलें`)}
            </button>
          ))}
        </div>
      ) : (
        <p>
          {tr(
            'To join, ask someone in your family to tap “Add family” in Next Meal and add',
            'जुड़ने के लिए परिवार में किसी से कहें कि Next Meal में “परिवार जोड़ें” दबाकर',
          )}{' '}
          <b>{person.email}</b>
          {tr('. Your family will then appear here.', ' जोड़ दें। फिर आपका परिवार यहाँ दिखेगा।')}
        </p>
      )}
      <div className="pair">
        <button
          className={`btn ${families.length ? 'line' : ''}`}
          onClick={() => setStarting(true)}
        >
          {tr('Start a new family', 'नया परिवार शुरू करें')}
        </button>
      </div>
      <button className="link" onClick={signOut}>
        {tr('Use another Google account', 'दूसरा Google अकाउंट चुनें')}
      </button>
    </>
  );
}

// What someone sees until their family's meals are open.
export default function Welcome() {
  const f = useFamily();
  return (
    <>
      <header className="brand">
        <b>Next Meal</b>
        <span>{tr('Aaj kya banega?', 'आज क्या बनेगा?')}</span>
      </header>
      <main className="pad">
        <Holes />
        <div className="welcome">
          {f.step === 'signin' && <SignIn {...f} />}
          {f.step === 'choose' && <Choose {...f} />}
          {f.step === 'opening' && !f.problem && (
            <>
              <h1>{tr('Opening…', 'खुल रहा है…')}</h1>
              <p>
                {tr(
                  'The first time on a phone, this needs the internet.',
                  'फ़ोन पर पहली बार खोलने के लिए इंटरनेट चाहिए।',
                )}
              </p>
            </>
          )}
          {f.problem && (
            <p role="alert" className="problem">
              {f.problem}
            </p>
          )}
          {f.step === 'opening' && f.problem && (
            <div className="pair">
              <button className="btn" onClick={() => location.reload()}>
                {tr('Try again', 'फिर कोशिश करें')}
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
