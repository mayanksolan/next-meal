import { Holes } from '../components/Small.jsx';
import { chooseLanguage } from '../state/language.js';

export const LANGUAGES = [
  ['hi', 'हिन्दी'],
  ['mix', 'Hinglish'],
  ['en', 'English'],
];

// Asked once on each phone, in both languages, before anything else.
export default function Language() {
  return (
    <>
      <header className="brand">
        <b>Next Meal</b>
      </header>
      <main className="pad">
        <Holes />
        <div className="welcome">
          <h1>
            <span lang="hi">भाषा चुनें</span>
            <br />
            Choose your language
          </h1>
          <p>
            <span lang="hi">ऐप इसी भाषा में दिखाएगा, बोलेगा और सुनेगा।</span>
            <br />
            The app will show, speak and listen in this language.
          </p>
          <div className="choices">
            {LANGUAGES.map(([id, name]) => (
              <button
                key={id}
                lang={id === 'mix' ? 'hi-Latn' : id}
                className="btn"
                onClick={() => chooseLanguage(id)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
