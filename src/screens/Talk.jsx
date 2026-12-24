import { useApp } from '../AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { Holes, RoundButton } from '../components/Small.jsx';
import { answer, hear, home, stopToType } from '../state/talk.js';
import { useTalk } from '../state/hooks.js';

const STATUS = {
  speaking: ['Speaking', 'Tap the mic to answer now'],
  starting: ['Getting ready', 'If your phone asks, allow the microphone'],
  listening: ['Listening', 'Answer, or ask for something else'],
  idle: ['Tap to talk', 'Or use the buttons'],
  none: ['Use the buttons', 'This browser cannot listen. Try Chrome.'],
};
const IDEAS = ['Something quick', 'Different sabji', 'Different dal', 'Leftovers today', 'Eating out', 'Ordering in', 'Tell the cook'];
const Chip = ({ text }) => <button className="chip" onClick={() => answer([text])}>{text}</button>;

// For when listening does not work. The mic on the phone's own keyboard can be used here too.
function TypeBox() {
  const submit = (e) => { e.preventDefault(); const text = new FormData(e.currentTarget).get('say').trim(); if (text) answer([text]); };
  return <form className="type" onSubmit={submit}><input name="say" aria-label="Type what you want to say" placeholder="Or type here" autoComplete="off" enterKeyHint="send" /><button className="btn">Send</button></form>;
}

export default function Talk() {
  const t = useTalk(), { openSheet } = useApp(), [heading, help] = STATUS[t.status];
  const hint = t.status === 'listening' && t.hearing ? `“${t.hearing}”` : t.status === 'idle' && t.problem ? t.problem : t.status === 'listening' && t.add ? 'Say it, or use the buttons' : help;
  return (
    <>
      <header className="said"><RoundButton icon="back" className="bare white" label="Back to today" onClick={home} /><span>{t.said && `You said “${t.said}”`}</span></header>
      <main className="pad">
        <Holes />
        <div className="answer" aria-live="polite">
          <h1>{t.title}</h1>
          {t.lines.map((l, i) => <p key={i}>{l}</p>)}
          {t.buttons.length > 0 && (
            <div className="pair wrap">
              {t.buttons.map(([label, words], i) => <button key={label} className={`btn ${i || t.buttons.length > 3 ? 'line' : ''}`} onClick={() => answer([words])}>{label}</button>)}
            </div>
          )}
        </div>
      </main>
      <section className={`voice ${t.status}`}>
        <div><button className="round mic" aria-label="Talk" onClick={hear}><Icon name="mic" /></button><div><strong>{heading}</strong>{hint}</div></div>
        {(t.status === 'idle' || t.status === 'none') && <TypeBox />}
        <div className="chips">
          {t.add ? (
            <>
              {t.add.name && <Chip text="Change name" />}
              <button className="chip" onClick={() => openSheet({ type: 'dish', draft: stopToType() })}>Type instead</button>
              <Chip text="Cancel" />
            </>
          ) : IDEAS.map((x) => <Chip key={x} text={x} />)}
        </div>
      </section>
    </>
  );
}
