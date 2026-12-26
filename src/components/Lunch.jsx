import { suggest } from '../logic/rules.js';
import { today, when } from '../logic/dates.js';
import { tr } from '../logic/lang.js';
import { nameOf } from '../logic/words.js';
import { commit, commitText, skip, whyText } from '../logic/household.js';
import { save } from '../state/save.js';
import { useHousehold } from '../state/hooks.js';
import { MicButton, NotCookingLink, RoundButton } from './Small.jsx';

// The suggested lunch for a day, with a swap for each dish and one button to accept it.
export default function Lunch({ date }) {
  const s = useHousehold(),
    { main, sabji, why } = suggest(s, date),
    dishes = [main, sabji].filter(Boolean),
    isToday = date === today();
  if (!dishes.length)
    return (
      <p className="note">
        {tr(
          'No dishes to suggest. Add some on the Dishes screen.',
          'सुझाने के लिए कोई डिश नहीं है। डिश वाली स्क्रीन पर जोड़ें।',
        )}
      </p>
    );
  const accept = () => {
    const ids = dishes.map((d) => d.id);
    save(commit(s, date, ids, 'lunch'), commitText(s, date, ids));
  };
  return (
    <>
      {dishes.map((d) => (
        <div className="dish" key={d.role}>
          <div>
            <h2>{nameOf(d)}</h2>
            <p>{whyText(why[d.id])}</p>
          </div>
          <RoundButton
            icon="swap"
            label={tr(`Change ${d.name}`, `${nameOf(d)} बदलें`)}
            onClick={() => save(skip(s, date, [d.id]))}
          />
        </div>
      ))}
      {isToday && main?.soak && (
        <p className="note">
          {tr(
            `${main.name} needs soaking the night before.`,
            `${nameOf(main)} को एक रात पहले भिगोना होता है।`,
          )}
        </p>
      )}
      <div className="pair">
        <button className="btn" onClick={accept}>
          {isToday
            ? tr("We're making this", 'यही बना रहे हैं')
            : tr(`Plan this for ${when(date)}`, `${when(date)} के लिए तय करें`)}
        </button>
        <MicButton />
      </div>
      <NotCookingLink date={date} meal="lunch" />
    </>
  );
}
