import { useApp } from '../AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { Holes, RoundButton } from '../components/Small.jsx';
import { answer, hear, home, stopToType } from '../state/talk/index.js';
import { useTalk } from '../state/hooks.js';
import { show, tr } from '../logic/lang.js';

const statuses = () => ({
  speaking: [
    tr('Speaking', 'बोल रहे हैं'),
    tr('Tap the mic to answer now', 'अभी जवाब देने के लिए माइक दबाएं'),
  ],
  starting: [
    tr('Getting ready', 'तैयार हो रहे हैं'),
    tr('If your phone asks, allow the microphone', 'फ़ोन पूछे तो माइक की अनुमति दें'),
  ],
  listening: [
    tr('Listening', 'सुन रहे हैं'),
    tr('Answer, or ask for something else', 'जवाब दें, या कुछ और पूछें'),
  ],
  idle: [tr('Tap to talk', 'बोलने के लिए दबाएं'), tr('Or use the buttons', 'या बटन दबाएं')],
  none: [
    tr('Use the buttons', 'बटन दबाएं'),
    tr('This browser cannot listen. Try Chrome.', 'यह ब्राउज़र सुन नहीं सकता। Chrome में खोलें।'),
  ],
});
const IDEAS = [
  ['Breakfast today', 'आज का नाश्ता'],
  ['Something quick', 'कुछ जल्दी वाला'],
  ['Different sabji', 'दूसरी सब्ज़ी'],
  ['Different dal', 'दूसरी दाल'],
  ['Leftovers today', 'आज बचा हुआ'],
  ['Eating out', 'बाहर खाएंगे'],
  ['Ordering in', 'खाना मंगवाएंगे'],
  ['Tell the cook', 'कुक को बताएं'],
];
const Chip = ({ text, label = text }) => (
  <button className="chip" onClick={() => answer([text], label)}>
    {label}
  </button>
);

// For when listening does not work. The mic on the phone's own keyboard can be used here too.
function TypeBox() {
  const submit = (e) => {
    e.preventDefault();
    const text = new FormData(e.currentTarget).get('say').trim();
    if (text) answer([text]);
  };
  return (
    <form className="type" onSubmit={submit}>
      <input
        name="say"
        aria-label={tr('Type what you want to say', 'जो कहना है वह लिखें')}
        placeholder={tr('Or type here', 'या यहाँ लिखें')}
        autoComplete="off"
        enterKeyHint="send"
      />
      <button className="btn">{tr('Send', 'भेजें')}</button>
    </form>
  );
}

export default function Talk() {
  const t = useTalk(),
    { openSheet } = useApp(),
    [heading, help] = statuses()[t.status];
  const hint =
    t.status === 'listening' && t.hearing
      ? `“${show(t.hearing)}”`
      : t.status === 'idle' && t.problem
        ? show(t.problem)
        : t.status === 'listening' && t.add
          ? tr('Say it, or use the buttons', 'बोलें, या बटन दबाएं')
          : help;
  return (
    <>
      <header className="said">
        <RoundButton
          icon="back"
          className="bare white"
          label={tr('Back to today', 'आज पर वापस')}
          onClick={home}
        />
        <span>{t.said && tr(`You said “${t.said}”`, `आपने कहा “${show(t.said)}”`)}</span>
      </header>
      <main className="pad">
        <Holes />
        <div className="answer" aria-live="polite">
          <h1>{show(t.title)}</h1>
          {t.lines.map((l, i) => (
            <p key={i}>{show(l)}</p>
          ))}
          {t.buttons.length > 0 && (
            <div className="pair wrap">
              {t.buttons.map(([label, words], i) => (
                <button
                  key={label}
                  className={`btn ${i || t.buttons.length > 3 ? 'line' : ''}`}
                  onClick={() => answer([words], label)}
                >
                  {show(label)}
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
      <section className={`voice ${t.status}`}>
        <div>
          <button className="round mic" aria-label={tr('Talk', 'बोलें')} onClick={hear}>
            <Icon name="mic" />
          </button>
          <div>
            <strong>{heading}</strong>
            {hint}
          </div>
        </div>
        {(t.status === 'idle' || t.status === 'none') && <TypeBox />}
        <div className="chips">
          {t.add ? (
            <>
              {t.add.name && <Chip text="Change name" label={tr('Change name', 'नाम बदलें')} />}
              <button
                className="chip"
                onClick={() => openSheet({ type: 'dish', draft: stopToType() })}
              >
                {tr('Type instead', 'लिखकर जोड़ें')}
              </button>
              <Chip text="Cancel" label={tr('Cancel', 'रहने दें')} />
            </>
          ) : (
            IDEAS.map(([text, hi]) => <Chip key={text} text={text} label={tr(text, hi)} />)
          )}
        </div>
      </section>
    </>
  );
}
