// Who is using this phone, and which family's meals it shows.
//   off      sharing is not set up; the phone keeps its own meals
//   opening  finding out who this is, or fetching the family's meals
//   signin   nobody is signed in
//   choose   signed in: join a family that added you, or start one
//   in       showing `family`
import { tr } from '../logic/lang.js';
import { toRecords } from '../logic/shared.js';
import { showToast } from './save.js';
import * as store from './store.js';
import { tiny } from './tiny.js';

const KEY = 'next-meal-family';
const START = { step: 'off', person: null, families: [], family: null, busy: false, problem: '' };
export const family = tiny(START);
const update = (part) => family.set({ ...family.get(), ...part });
const remember = (id) => {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    /* asked again next time */
  }
};
const remembered = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

let cloud, stopFamilies, stopRecords, openId;

export async function open(connect) {
  update({ ...START, step: 'opening' });
  try {
    cloud = await connect();
  } catch {
    return update({
      problem: tr(
        'Next Meal could not open. Check the internet, then try again.',
        'Next Meal नहीं खुला। इंटरनेट देखकर फिर कोशिश करें।',
      ),
    });
  }
  cloud.watchPerson((person) => {
    close();
    stopFamilies?.();
    if (!person) return update({ ...START, step: 'signin' });
    update({ step: 'opening', person, problem: '' });
    stopFamilies = cloud.watchFamilies(person.email, found, () =>
      update({
        step: 'opening',
        problem: tr(
          'Your families could not be read. Close Next Meal and open it again.',
          'आपके परिवार की जानकारी नहीं मिली। Next Meal बंद करके फिर खोलें।',
        ),
      }),
    );
  });
}

function found(families, sure) {
  const mine = families.find((f) => f.id === (openId ?? remembered())),
    { step, family: was } = family.get();
  update({ families });
  if (mine) {
    update({ family: mine });
    return enter(mine.id);
  }
  // An empty answer from this phone's own copy only means it has not heard from the internet yet.
  if (!sure) return;
  if (openId) {
    close();
    remember(null);
    showToast(tr(`You are no longer in ${was.name}.`, `अब आप ${was.name} में नहीं हैं।`));
  }
  if (step !== 'choose' || was) update({ step: 'choose', family: null });
}
function enter(id) {
  if (openId === id) return;
  close();
  openId = id;
  remember(id);
  stopRecords = cloud.watchRecords(
    id,
    (all) => {
      if (!all.dishes || !all.home) return;
      store.receive(all, (list) =>
        cloud
          .send(id, list)
          .catch(() =>
            showToast(tr('That could not be saved for the family.', 'यह परिवार के लिए सेव नहीं हुआ।')),
          ),
      );
      if (family.get().step !== 'in') update({ step: 'in', busy: false, problem: '' });
    },
    () => {
      if (family.get().step === 'opening')
        update({
          problem: tr(
            'Your family could not be opened. Please try again.',
            'आपका परिवार नहीं खुला। फिर कोशिश करें।',
          ),
        });
    },
  );
}
function close() {
  stopRecords?.();
  stopRecords = openId = undefined;
  store.leaveFamily();
}

const offline = () =>
  tr('There is no internet. Connect, then try again.', 'इंटरनेट नहीं है। जोड़कर फिर कोशिश करें।');
const WHY = {
  'auth/popup-blocked': () =>
    tr(
      'Chrome blocked the Google window. Allow pop-ups for this page, then try again.',
      'Chrome ने Google की विंडो रोक दी। इस पेज के लिए पॉप-अप चालू करके फिर कोशिश करें।',
    ),
  'auth/network-request-failed': () => offline(),
  'auth/unauthorized-domain': () =>
    tr('This web address is not allowed to sign in yet.', 'इस पते से अभी साइन इन नहीं हो सकता।'),
};
const CLOSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];
export async function signIn() {
  update({ problem: '', busy: true });
  try {
    await cloud.signIn();
    update({ busy: false });
  } catch (e) {
    update({
      busy: false,
      problem: CLOSED.includes(e.code)
        ? ''
        : (WHY[e.code]?.() ??
          tr(
            'Google sign-in did not work. Please try again.',
            'Google साइन इन नहीं हुआ। फिर कोशिश करें।',
          )),
    });
  }
}

export function join(id) {
  update({ step: 'opening', family: family.get().families.find((f) => f.id === id) });
  enter(id);
}
// The new family begins with the dishes and meals already on this phone.
export async function startFamily(name) {
  if (!navigator.onLine) return update({ problem: offline() });
  update({ busy: true, problem: '' });
  try {
    const id = await cloud.startFamily(family.get().person.email, name, toRecords(store.get()));
    remember(id);
    found(family.get().families, true);
  } catch {
    update({
      busy: false,
      problem: tr(
        'The family could not be started. Please try again.',
        'परिवार शुरू नहीं हो पाया। फिर कोशिश करें।',
      ),
    });
  }
}

export async function addPerson(text) {
  const email = text.trim().toLowerCase(),
    { family: f } = family.get();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return tr('Check the email address.', 'ईमेल पता देख लें।');
  if (f.emails.includes(email))
    return tr(`${email} is already in the family.`, `${email} पहले से परिवार में है।`);
  if (f.emails.length >= 20)
    return tr('A family can have up to 20 people.', 'एक परिवार में 20 लोग तक हो सकते हैं।');
  cloud
    .addPerson(f.id, email)
    .catch(() => showToast(tr(`${email} could not be added.`, `${email} को जोड़ नहीं पाए।`)));
  return '';
}
export const removePerson = (email) =>
  cloud
    .removePerson(family.get().family.id, email)
    .catch(() => showToast(tr(`${email} could not be removed.`, `${email} को हटा नहीं पाए।`)));

// Deletes the family and its meals for everyone. Returns whether it worked.
export async function deleteFamily() {
  const { id, name } = family.get().family;
  if (!navigator.onLine) {
    showToast(offline());
    return false;
  }
  try {
    await cloud.deleteFamily(id);
  } catch {
    showToast(
      tr(
        `${name} could not be deleted. Please try again.`,
        `${name} को मिटा नहीं पाए। फिर कोशिश करें।`,
      ),
    );
    return false;
  }
  if (openId === id) {
    close();
    remember(null);
    update({
      step: 'choose',
      family: null,
      families: family.get().families.filter((f) => f.id !== id),
    });
  }
  showToast(tr(`${name} was deleted.`, `${name} मिटा दिया गया।`));
  return true;
}

// Waits for changes still on their way, because signing out clears this phone's copy.
export async function signOut() {
  const sent = await Promise.race([
    cloud.allSent().then(() => true),
    new Promise((r) => setTimeout(r, 5000, false)),
  ]);
  if (!sent)
    return showToast(
      tr(
        'Some meals are not shared yet. Connect to the internet, then sign out.',
        'कुछ खाना अभी साझा नहीं हुआ है। इंटरनेट जोड़कर साइन आउट करें।',
      ),
    );
  remember(null);
  close();
  stopFamilies?.();
  try {
    await cloud.signOut();
  } finally {
    // Starts afresh even if that failed part way, and shows whether anyone is still signed in.
    globalThis.location?.reload();
  }
}
