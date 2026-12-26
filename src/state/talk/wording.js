// The buttons and sentences the conversation uses in more than one place.
import { browserName } from '../voice.js';
import { today, when } from '../../logic/dates.js';
import { low, nameOf } from '../../logic/words.js';
import { tr } from '../../logic/lang.js';
import { mealText } from '../../logic/household.js';

// ---- Buttons ----
export const done = () => [tr('Done', 'ठीक है'), 'stop'];
export const undoIt = () => [tr('Undo', 'वापस लें'), 'undo'];
export const makeThis = () => [tr('Yes, make this', 'हाँ, यही'), 'yes'];
export const another = (words) => [tr('Another one', 'कुछ और'), words];
export const choices = () => [makeThis(), another('something else')];
export const addAnother = () => [tr('Add another', 'एक और जोड़ें'), 'add another dish'];

// ---- Sentences ----
export const soakFirst = (d) =>
  tr(`${d.name} needs soaking the night before.`, `${nameOf(d)} को एक रात पहले भिगोना होता है।`);
export const soakNow = (d) =>
  tr(`Soak ${low(d.name)} tonight for tomorrow.`, `कल के लिए आज रात ${nameOf(d)} भिगो दें।`);
export const savedFor = (date, meal) =>
  tr(
    `${date > today() ? 'Planned' : 'Saved'} for ${when(date)}${meal ? `, ${meal}` : ''}.`,
    `${when(date)}${meal ? ` ${mealText(meal, true)}` : ''} के लिए ${date > today() ? 'तय हो गया' : 'दर्ज हो गया'}।`,
  );
export const often = (n) =>
  ({
    7: tr('every week', 'हर हफ़्ते'),
    14: tr('every 2 weeks', 'दो हफ़्ते में एक बार'),
    21: tr('every 3 weeks', 'तीन हफ़्ते में एक बार'),
    35: tr('about once a month', 'महीने में एक बार'),
  })[n];
export const sorry = () => tr("Sorry, I didn't get that. ", 'माफ़ कीजिए, समझ नहीं आया। ');

// ---- Why listening did not work ----
const PROBLEMS = {
  'no-speech': () =>
    tr(
      'I did not hear anything. Tap the mic and try again.',
      'कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।',
    ),
  'no-start': () =>
    tr(
      `The microphone works, but ${browserName()} did not start listening. Type below, or tap the mic on your keyboard.`,
      `माइक ठीक है, पर ${browserName()} ने सुनना शुरू नहीं किया। नीचे लिखिए, या कीबोर्ड का माइक दबाइए।`,
    ),
  'not-allowed': () =>
    tr(
      'The microphone is turned off for this site. Allow it in the browser settings, or use the buttons.',
      'इस साइट के लिए माइक बंद है। ब्राउज़र की सेटिंग में माइक चालू करें, या बटन दबाएं।',
    ),
  'service-not-allowed': () =>
    tr(
      'This browser does not allow listening. Try Chrome, or use the buttons.',
      'यह ब्राउज़र सुन नहीं सकता। Chrome में खोलें, या बटन दबाएं।',
    ),
  network: () =>
    tr(
      'Listening needs the internet. The buttons still work.',
      'सुनने के लिए इंटरनेट चाहिए। बटन फिर भी चलेंगे।',
    ),
  aborted: () =>
    tr(
      'The phone stopped listening. A call or another app may be using the microphone.',
      'फ़ोन ने सुनना बंद कर दिया। शायद कोई कॉल या दूसरा ऐप माइक इस्तेमाल कर रहा है।',
    ),
  'audio-capture': () =>
    tr('No microphone was found. The buttons still work.', 'माइक नहीं मिला। बटन फिर भी चलेंगे।'),
};
export const problemText = (error) =>
  PROBLEMS[error]?.() ??
  tr(
    `Listening stopped (${error}). Tap the mic to try again.`,
    `सुनना रुक गया (${error})। माइक फिर दबाइए।`,
  );
