import { useEffect, useRef, useState } from 'react';
import { RoundButton } from './Small.jsx';
import { readDish } from '../logic/adddish.js';
import { roman } from '../logic/hindi.js';
import { show, tr } from '../logic/lang.js';
import { canListen, hush, listenWell } from '../state/voice.js';

const PROBLEMS = {
  'not-allowed': () =>
    tr(
      'The microphone is turned off for this site. You can type instead.',
      'इस साइट के लिए माइक बंद है। आप लिख सकते हैं।',
    ),
  network: () =>
    tr(
      'Listening needs the internet. You can type instead.',
      'सुनने के लिए इंटरनेट चाहिए। आप लिख सकते हैं।',
    ),
};
const problem = (error) =>
  PROBLEMS[error]?.() ??
  tr('I did not catch that. Tap the mic again, or type.', 'समझ नहीं आया। माइक फिर दबाएं, या लिखें।');

// The name box with a mic beside it. The app never speaks here, and listens only after a tap.
export default function SayDish({ on, fill, read = readDish, tip, children }) {
  const [state, setState] = useState('idle'),
    [note, setNote] = useState(''),
    turn = useRef(0),
    words = useRef('');
  useEffect(
    () => () => {
      turn.current++;
      hush();
    },
    [],
  );
  if (!on || !canListen) return children;

  const finish = (heard) => {
    const got = heard ? read(roman(heard)) : {},
      useful = Object.keys(got).length > 0;
    if (useful) fill(got);
    setState('idle');
    setNote(useful ? tr('Filled in. Check it, then save.', 'भर दिया। देखकर सेव करें।') : problem());
  };
  async function tap() {
    const mine = ++turn.current,
      wanted = () => mine === turn.current;
    // A second tap means "that is all": use what was heard so far.
    if (state !== 'idle') {
      hush();
      if (words.current) return finish(words.current);
      setState('idle');
      return setNote('');
    }
    words.current = '';
    setNote('');
    setState('starting');
    const r = await listenWell((x) => {
      if (!wanted()) return;
      if (x.on) setState('listening');
      else {
        words.current = x.words;
        setNote(`“${show(x.words)}”`);
      }
    }, wanted);
    if (!wanted()) return;
    if (r.heard) return finish(r.heard[0]);
    setState('idle');
    setNote(problem(r.error));
  }
  const help = {
    idle:
      tip ??
      tr(
        'Type the name. Or tap the mic and say it, like “palak paneer, sabji, every two weeks”.',
        'नाम लिखें। या माइक दबाकर बोलें, जैसे “पालक पनीर, सब्ज़ी, हर हफ़्ते”।',
      ),
    starting: tr('Getting ready…', 'तैयार हो रहे हैं…'),
    listening: tr('Listening. Say the dish.', 'सुन रहे हैं। डिश बोलें।'),
  };
  return (
    <>
      <div className={`saybox ${state}`}>
        {children}
        <RoundButton
          type="button"
          icon="mic"
          className="mic"
          label={
            state === 'idle' ? tr('Say it instead', 'बोलकर भरें') : tr('Stop listening', 'सुनना बंद करें')
          }
          onClick={tap}
        />
      </div>
      <p className="tip" aria-live="polite">
        {note || help[state]}
      </p>
    </>
  );
}
