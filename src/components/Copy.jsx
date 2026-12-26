import { useRef, useState } from 'react';
import { makeCopy, readCopy } from '../logic/copy.js';
import { nice, today } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { useFamily, useHousehold } from '../state/hooks.js';
import { save, showToast } from '../state/save.js';
import * as store from '../state/store.js';

function download() {
  const url = URL.createObjectURL(
      new Blob([makeCopy(store.get(), today())], { type: 'application/json' }),
    ),
    link = document.createElement('a');
  link.href = url;
  link.download = `next-meal-${today()}.json`;
  link.click();
  // The browser needs the address a little longer to finish the download.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  showToast(tr('Copy saved in your downloads.', 'कॉपी आपके डाउनलोड में सेव हो गई।'));
}

// Keeps a copy of the dishes and meals as a file, and puts one back.
export default function Copy() {
  const s = useHousehold(),
    { step } = useFamily(),
    [copy, setCopy] = useState(null),
    [problem, setProblem] = useState(''),
    file = useRef(null);
  async function choose(e) {
    const input = e.currentTarget,
      [chosen] = input.files;
    if (!chosen) return;
    const got = readCopy(await chosen.text().catch(() => ''));
    // Lets the same file be chosen again.
    input.value = '';
    setCopy(got);
    setProblem(
      got
        ? ''
        : tr(
            'That file is not a Next Meal copy, or it is damaged. Nothing was changed.',
            'यह फ़ाइल Next Meal की कॉपी नहीं है, या ख़राब है। कुछ नहीं बदला।',
          ),
    );
  }
  function putBack() {
    save({ ...copy.household, theme: s.theme }, tr('The copy is back.', 'कॉपी वापस आ गई।'));
    setCopy(null);
  }
  const dishes = copy?.household.dishes.filter((d) => !d.hidden).length,
    days = copy && Object.keys(copy.household.days).length;
  return (
    <section className="about" aria-labelledby="copy">
      <h2 id="copy">{tr('Keep a copy', 'कॉपी रखें')}</h2>
      {copy ? (
        <div role="alert">
          <p>
            {tr(
              `This copy is from ${nice(copy.date)} ${copy.date.slice(0, 4)}. It has ${dishes} dishes and meals from ${days} ${days === 1 ? 'day' : 'days'}.`,
              `यह कॉपी ${nice(copy.date)} ${copy.date.slice(0, 4)} की है। इसमें ${dishes} डिश और ${days} दिन का खाना है।`,
            )}
          </p>
          <p>
            <b>
              {step === 'in'
                ? tr(
                    'It replaces the dishes and meals everyone in your family sees now.',
                    'यह परिवार में सबकी अभी की डिश और खाने की जगह ले लेगी।',
                  )
                : tr(
                    'It replaces the dishes and meals in the app now.',
                    'यह ऐप की अभी की डिश और खाने की जगह ले लेगी।',
                  )}
            </b>
          </p>
          <div className="pair">
            <button className="btn line" onClick={() => setCopy(null)}>
              {tr('Cancel', 'रहने दें')}
            </button>
            <button className="btn" onClick={putBack}>
              {tr('Replace', 'बदल दें')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p>
            {tr(
              'Saves your dishes and meals as a file. If something goes wrong, you can put it back.',
              'आपकी डिश और खाना एक फ़ाइल में सेव होगा। कुछ गड़बड़ हो तो इसे वापस ला सकते हैं।',
            )}
          </p>
          <div className="pair wrap">
            <button className="btn" onClick={download}>
              {tr('Save a copy', 'कॉपी सेव करें')}
            </button>
            <button className="btn line" onClick={() => file.current.click()}>
              {tr('Put a copy back', 'कॉपी वापस लाएं')}
            </button>
          </div>
          <p role="alert" className="problem">
            {problem}
          </p>
        </>
      )}
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={tr('Copy to put back', 'वापस लाने वाली कॉपी')}
        onChange={choose}
      />
    </section>
  );
}
