import Copy from '../components/Copy.jsx';
import Family from '../components/Family.jsx';
import Icon from '../components/Icon.jsx';
import { BackLink } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { LANGUAGES } from './Language.jsx';
import * as store from '../state/store.js';
import { tr } from '../logic/lang.js';
import { cameFrom } from '../state/route.js';
import { chooseLanguage } from '../state/language.js';
import { useHousehold, useLanguage } from '../state/hooks.js';

// The colours here draw the small pictures. The themes themselves are in app.css.
const THEMES = [
  {
    id: 'turmeric',
    name: ['Green and turmeric', 'हरा और हल्दी'],
    about: ['The app starts with this', 'ऐप इसी से शुरू होता है'],
    main: '#0c5a45',
    accent: '#f2b51d',
    late: '#a8401a',
    light: '#e3f0ea',
  },
  {
    id: 'red',
    name: ['Green and red', 'हरा और लाल'],
    about: ['Crisp, like a printed calendar', 'छपे कैलेंडर जैसा'],
    main: '#0c5a45',
    accent: '#c4122e',
    late: '#c4122e',
    light: '#e3f0ea',
  },
  {
    id: 'navy',
    name: ['Navy and turmeric', 'नीला और हल्दी'],
    about: ['Modern, strong contrast', 'नया अंदाज़, साफ़ दिखता है'],
    main: '#1c2f63',
    accent: '#f2b51d',
    late: '#b03a12',
    light: '#e6eaf5',
  },
  {
    id: 'maroon',
    name: ['Maroon and marigold', 'मैरून और गेंदा'],
    about: ['Rich and festive', 'त्योहार जैसा'],
    main: '#7a1c3a',
    accent: '#f2a71b',
    late: '#a84300',
    light: '#f8e8ec',
  },
];

const Picture = ({ main, accent, late, light }) => (
  <svg aria-hidden="true" width="72" height="90" viewBox="0 0 84 104">
    <rect width="84" height="104" fill={main} />
    <rect x="8" y="10" width="68" height="50" rx="2" fill="#fff" />
    <rect x="14" y="17" width="18" height="15" rx="2" fill={main} />
    <rect x="37" y="19" width="32" height="4" rx="2" fill="#222" />
    <rect x="37" y="27" width="22" height="4" rx="2" fill={light} />
    <rect x="14" y="42" width="38" height="11" rx="5" fill={main} />
    <circle cx="64" cy="47.5" r="6.5" fill={accent} />
    <rect x="8" y="66" width="68" height="30" rx="2" fill="#fff" />
    <rect x="12" y="71" width="26" height="20" fill={light} />
    <rect x="42" y="71" width="16" height="20" fill={main} />
    <rect x="64" y="71" width="7" height="7" fill={late} />
  </svg>
);

export default function Settings() {
  const s = useHousehold(),
    language = useLanguage();
  return (
    <>
      <header className="top">
        <div>
          <BackLink />
          <h1>{tr('Settings', 'सेटिंग')}</h1>
        </div>
      </header>
      <main className="sheet">
        <div className="about">
          <h2>{tr('Language', 'भाषा')}</h2>
          <p>
            {tr(
              'For what this phone shows, says and hears.',
              'यह फ़ोन इसी भाषा में दिखाएगा, बोलेगा और सुनेगा।',
            )}
          </p>
          <div className="pair">
            {LANGUAGES.map(([id, name]) => (
              <button
                key={id}
                lang={id === 'mix' ? 'hi-Latn' : id}
                className={`btn ${language === id ? '' : 'line'}`}
                aria-pressed={language === id}
                onClick={() => chooseLanguage(id)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <Family />
        <Copy />
        <div className="about">
          <h2>{tr('Colours', 'रंग')}</h2>
          <p>{tr('This changes only your phone.', 'यह सिर्फ़ आपके फ़ोन पर बदलेगा।')}</p>
        </div>
        {THEMES.map((t) => (
          <button
            key={t.id}
            className="theme"
            aria-pressed={s.theme === t.id}
            onClick={() => store.set({ ...s, theme: t.id }, { undoable: false })}
          >
            <Picture {...t} />
            <span>
              <b>{tr(...t.name)}</b>
              {tr(...t.about)}
            </span>
            <span className="tick">
              <Icon name="check" />
            </span>
          </button>
        ))}
        <p className="version">
          {tr(`This version is from ${__MADE__}.`, `ऐप का यह रूप ${__MADE__} का है।`)}
        </p>
      </main>
      <Tabs current={cameFrom()} />
    </>
  );
}
