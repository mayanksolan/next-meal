import { tr } from '../logic/lang.js';

// The phone's own speaking and listening. Everything still works by touch without it.
const Recogniser = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const canListen = Boolean(Recogniser);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let active = null,
  released = Promise.resolve(),
  latest = 0,
  speaking = null;

export function speak(text) {
  return new Promise((done) => {
    const synth = globalThis.speechSynthesis;
    if (!synth) return done();
    synth.cancel();
    // Kept in `speaking`, because Chrome can lose one that nothing holds on to, and never say it ended.
    const u = (speaking = new SpeechSynthesisUtterance(text)),
      voices = synth.getVoices();
    u.lang = tr('en-IN', 'hi-IN');
    u.rate = 0.95;
    u.voice = voices.find((v) => v.lang.replace('_', '-') === u.lang) ?? null;
    // Some phones never report the end, so also check whether it has gone quiet, and never wait for ever.
    let started = false;
    const end = () => {
      clearTimeout(limit);
      clearInterval(check);
      if (speaking === u) speaking = null;
      done();
    };
    const limit = setTimeout(end, 2500 + text.length * 90),
      check = setInterval(() => {
        if (synth.speaking) started = true;
        else if (started && !synth.pending) end();
      }, 200);
    u.onend = u.onerror = end;
    synth.speak(u);
  });
}

// How long to wait for the microphone to come on, and then for someone to say something.
export const limits = { start: 5000, silence: 12000 };

// Asks for the microphone itself, apart from the speech service. Resolves to null when it works, or
// to an error. It waits as long as the person needs to answer the browser's question.
const MIC = {
  NotAllowedError: 'not-allowed',
  SecurityError: 'not-allowed',
  NotFoundError: 'audio-capture',
  NotReadableError: 'aborted',
  AbortError: 'aborted',
};
export async function tryMic() {
  if (!globalThis.navigator?.mediaDevices?.getUserMedia) return null;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
    await wait(300);
    return null;
  } catch (e) {
    return MIC[e.name] ?? 'audio-capture';
  }
}
const mustAsk = async () => {
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state === 'prompt';
  } catch {
    return false;
  }
};
export function browserName() {
  const n = globalThis.navigator ?? {},
    ua = n.userAgent ?? '';
  return n.brave
    ? 'Brave'
    : ([
        ['SamsungBrowser', 'Samsung Internet'],
        ['EdgA?', 'Edge'],
        ['OPR', 'Opera'],
        ['Firefox', 'Firefox'],
        ['; wv', tr('This app’s built-in browser', 'इस ऐप का ब्राउज़र')],
        ['Chrome', 'Chrome'],
      ].find(([k]) => new RegExp(k).test(ua))?.[1] ?? tr('This browser', 'यह ब्राउज़र'));
}

// Resolves to { heard: [guesses] } or { error }. `tell` hears { on } once the microphone is really
// on, and { words } while someone is speaking.
export async function listen(tell = () => {}) {
  if (!Recogniser) return { error: 'unsupported' };
  // A phone gives its microphone to one listener at a time, and takes a moment to let go of it.
  hush();
  const mine = ++latest;
  await Promise.race([released, wait(1000)]);
  // Until someone allows the microphone, a phone does not say that listening has started.
  if (await mustAsk()) {
    const error = await tryMic();
    if (error) return { error };
  }
  if (mine !== latest) return { error: 'replaced' };
  return new Promise((done) => {
    const r = new Recogniser();
    let result = { error: 'no-speech' },
      partly = '',
      letGo;
    released = new Promise((f) => {
      letGo = f;
    });
    active = r;
    const end = (x) => {
      clearTimeout(limit);
      if (active === r) active = null;
      done(x);
    };
    const answer = () =>
      !result.heard && partly && result.error === 'no-speech' ? { heard: [partly] } : result;
    // Some phones never say that they stopped. Without a limit the mic would flash for ever.
    let limit;
    const giveUp = (ms, make) => {
      clearTimeout(limit);
      limit = setTimeout(() => {
        const x = make();
        r.abort();
        end(x);
      }, ms);
    };
    giveUp(limits.start, () => ({ error: 'no-start' }));
    r.lang = tr('en-IN', 'hi-IN');
    r.maxAlternatives = 5;
    r.interimResults = true;
    r.onstart = () => {
      giveUp(limits.silence, answer);
      if (active === r) tell({ on: true });
    };
    r.onresult = (e) => {
      const last = e.results[e.results.length - 1],
        heard = Array.from(last, (a) => a.transcript).filter((t) => t.trim());
      if (!heard.length) return;
      giveUp(limits.silence / 3, answer);
      if (last.isFinal) result = { heard };
      else partly = heard[0];
      if (active === r) tell({ words: heard[0] });
    };
    r.onerror = (e) => {
      if (!result.heard) result = { error: e.error };
    };
    // Some phones stop without a final answer. What they had so far is better than nothing.
    r.onend = () => {
      letGo();
      end(answer());
    };
    try {
      r.start();
    } catch {
      letGo();
      end({ error: 'failed' });
    }
  });
}
// The same, with a second try when a phone gives up early. `wanted` says whether anyone still waits for it.
export async function listenWell(tell, wanted) {
  let r = await listen(tell);
  // Phones give up after a short silence. Give people a second chance to answer.
  if (r.error === 'no-speech' && wanted()) r = await listen(tell);
  // Nothing started. See whether it is the microphone or the speech service, and try once more.
  if (r.error === 'no-start' && wanted()) {
    const error = await tryMic();
    r = error ? { error } : wanted() ? await listen(tell) : r;
  }
  return r;
}
export function hush() {
  latest++;
  globalThis.speechSynthesis?.cancel();
  active?.abort();
  active = null;
}
