// The phone's own speaking and listening. Everything still works by touch without it.
const Recogniser = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const canListen = Boolean(Recogniser);
let active = null, speaking = null;

export function speak(text) {
  return new Promise((done) => {
    const synth = globalThis.speechSynthesis;
    if (!synth) return done();
    synth.cancel();
    // Kept in `speaking`, because Chrome can lose one that nothing holds on to, and never say it ended.
    const u = speaking = new SpeechSynthesisUtterance(text), voices = synth.getVoices();
    u.lang = 'en-IN'; u.rate = 0.95;
    u.voice = voices.find((v) => v.lang.replace('_', '-') === 'en-IN') ?? null;
    // Some phones never report the end, so also check whether it has gone quiet, and never wait for ever.
    let started = false;
    const end = () => { clearTimeout(limit); clearInterval(check); if (speaking === u) speaking = null; done(); };
    const limit = setTimeout(end, 2500 + text.length * 90), check = setInterval(() => { if (synth.speaking) started = true; else if (started && !synth.pending) end(); }, 200);
    u.onend = u.onerror = end;
    synth.speak(u);
  });
}

// Resolves to { heard: [guesses] } or { error }.
export function listen() {
  return new Promise((done) => {
    if (!Recogniser) return done({ error: 'unsupported' });
    const r = new Recogniser(); active = r;
    let result = { error: 'no-speech' };
    r.lang = 'en-IN'; r.maxAlternatives = 5; r.interimResults = false;
    r.onresult = (e) => { result = { heard: Array.from(e.results[0], (a) => a.transcript) }; };
    r.onerror = (e) => { result = { error: e.error }; };
    r.onend = () => { if (active === r) active = null; done(result); };
    try { r.start(); } catch { done({ error: 'failed' }); }
  });
}
export function hush() { globalThis.speechSynthesis?.cancel(); active?.abort(); active = null; }
