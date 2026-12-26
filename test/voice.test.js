// A pretend phone that never says it has finished speaking, and gives up listening too soon.
import test from 'node:test';
import assert from 'node:assert/strict';
const spoken = [],
  replies = [];
let listens = 0;
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};
globalThis.speechSynthesis = {
  speaking: false,
  pending: false,
  getVoices: () => [],
  cancel() {
    this.speaking = false;
  },
  speak(u) {
    spoken.push(u.text);
    this.speaking = true;
    setTimeout(() => {
      this.speaking = false;
    }, 300);
  },
};
// Only one can use the microphone, and it takes a moment to let go, as on a real phone.
let using = null;
globalThis.SpeechRecognition = class {
  start() {
    if (using) {
      setTimeout(() => {
        this.onerror({ error: 'aborted' });
        this.onend();
      }, 1);
      return;
    }
    using = this;
    listens++;
    const r = replies.shift();
    setTimeout(() => this.onstart?.(), 2);
    if (r) this.timer = setTimeout(() => this.finish(r), r.after ?? 5);
  }
  finish(r) {
    const words = (t, isFinal) =>
      this.onresult({ results: [Object.assign([{ transcript: t }], { isFinal })] });
    if (r.error) this.onerror(r);
    else if (r.partly) words(r.partly, false);
    else words(r.heard, true);
    using = null;
    this.onend();
  }
  abort() {
    clearTimeout(this.timer);
    setTimeout(() => {
      if (using === this) this.finish({ error: 'aborted' });
    }, 60);
  }
};
globalThis.location = { hash: '#talk' };
const { limits } = await import('../src/state/voice.js');
const store = await import('../src/state/store.js'),
  { answer, hear, start, talk } = await import('../src/state/talk/index.js');
(await import('../src/logic/dates.js')).clock.hour = () => 10;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('tapping the mic listens at once, without speaking first', async () => {
  start();
  await wait(40);
  assert.equal(talk.get().status, 'listening');
  assert.ok(talk.get().title);
  assert.deepEqual(spoken, []);
  replies.push({ heard: 'stop' });
  hear();
  await wait(200);
});
test('it listens as soon as it goes quiet, listens again after a silence, and understands', async () => {
  replies.push({ error: 'no-speech' }, { heard: 'today we are making lobia and tomato aloo' });
  const before = listens;
  start();
  answer(['whats for lunch']);
  await wait(900);
  assert.equal(listens - before, 3, 'the silence, the answer, and now the yes');
  assert.equal(talk.get().status, 'listening');
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
  assert.doesNotMatch(spoken[0], /not saved/i);
  assert.ok(spoken[0].length < 110, spoken[0]);
  assert.deepEqual(store.get().days, {});
});
test('a microphone taken by a call is explained, and the mic still works after', async () => {
  replies.push({ error: 'aborted' });
  start();
  await wait(900);
  assert.equal(talk.get().status, 'idle');
  assert.match(talk.get().problem, /A call or another app/);
  const before = listens;
  replies.push({ heard: 'stop' });
  start();
  await wait(900);
  assert.equal(listens, before + 1);
});
test('tapping the mic while it is speaking or already listening still hears the answer', async () => {
  start();
  answer(['whats for lunch']);
  await wait(150);
  assert.equal(talk.get().status, 'speaking');
  replies.push({ heard: 'today we are making lobia and tomato aloo' });
  hear();
  await wait(400);
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?', 'tapped while speaking');
  start();
  await wait(700);
  assert.equal(talk.get().status, 'listening');
  replies.push({ heard: 'we are making lobia and tomato aloo' });
  hear();
  await wait(400);
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?', 'tapped while listening');
  start();
  await wait(700);
  replies.push({ heard: 'we are making lobia and tomato aloo' });
  hear();
  hear();
  hear();
  await wait(500);
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?', 'tapped again and again');
});
test('it says why it stopped when nothing was heard', async () => {
  replies.push({ error: 'no-speech' }, { error: 'no-speech' });
  start();
  await wait(900);
  assert.equal(talk.get().status, 'idle');
  assert.match(talk.get().problem, /did not hear anything/);
});
test('words are shown while speaking, and used if the phone stops without a final answer', async () => {
  replies.push({ error: 'no-speech', after: 1 }, { partly: 'we are making lobia and tomato aloo' });
  start();
  await wait(900);
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
});
test('a phone that goes silent for ever does not leave the mic flashing', async () => {
  Object.assign(limits, { start: 100, silence: 100 });
  start();
  await wait(1200);
  assert.equal(talk.get().status, 'idle');
  assert.match(talk.get().problem, /did not hear anything/);
  Object.assign(limits, { start: 5000, silence: 12000 });
});
// ---- When listening never starts ----
const micIs = (state, answerAfter, error) =>
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      userAgent: 'Android SamsungBrowser/30 Chrome/140',
      permissions: { query: async () => ({ state }) },
      mediaDevices: {
        getUserMedia: async () => {
          await wait(answerAfter);
          if (error) throw Object.assign(new Error(), { name: error });
          return { getTracks: () => [{ stop() {} }] };
        },
      },
    },
  });
const deaf = async (run) => {
  const real = globalThis.SpeechRecognition.prototype.start;
  globalThis.SpeechRecognition.prototype.start = function () {
    this.dead = true;
  };
  Object.assign(limits, { start: 80 });
  await run();
  globalThis.SpeechRecognition.prototype.start = real;
  Object.assign(limits, { start: 5000 });
};

test('it waits for the person to allow the microphone, then listens', async () => {
  micIs('prompt', 400);
  Object.assign(limits, { start: 100 });
  replies.push({ heard: 'we are making lobia and tomato aloo' });
  start();
  await wait(250);
  assert.equal(talk.get().status, 'starting');
  await wait(1600);
  assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
  Object.assign(limits, { start: 5000 });
});
test('a microphone that is not allowed is named as the cause', async () => {
  micIs('prompt', 10, 'NotAllowedError');
  start();
  await wait(1300);
  assert.match(talk.get().problem, /turned off for this site/);
});
test('a browser that never starts listening is named, and typing works', () =>
  deaf(async () => {
    micIs('granted', 10);
    start();
    await wait(3600);
    assert.match(talk.get().problem, /microphone works, but Samsung Internet did not start/);
    answer(['we are making lobia and tomato aloo']);
    await wait(500);
    assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
    assert.equal(talk.get().status, 'idle', 'it does not try to listen again by itself');
  }));

// ---- In Hindi ----
test('in Hindi it listens, asks and answers in Hindi', async () => {
  const { setWords } = await import('../src/logic/lang.js');
  setWords('hi');
  micIs('granted', 1);
  spoken.length = 0;
  replies.push({ heard: 'आज हम लोबिया और टमाटर आलू बना रहे हैं' });
  start();
  await wait(1900); // the test before left the mic held
  assert.equal(talk.get().title, 'लोबिया और टमाटर आलू?');
  assert.match(talk.get().lines[0], /नई डिश/);
  assert.equal(talk.get().said, 'आज हम लोबिया और टमाटर आलू बना रहे हैं');
  assert.ok(spoken.length && spoken.every((t) => !/[a-z]/i.test(t)), spoken.join(' | '));
  replies.push({ heard: 'हां' });
  hear();
  await wait(900);
  const added = store.get().dishes.at(-1);
  assert.deepEqual([added.name, added.hi], ['Tamatar aloo', 'टमाटर आलू']);
  assert.match(talk.get().lines[0], /आज के लिए दर्ज/);
  assert.ok(
    spoken.every((t) => !/[a-z]/i.test(t)),
    spoken.join(' | '),
  );
  setWords('en');
});
test('in Hinglish it shows English letters and speaks Hindi', async () => {
  const { show, setWords } = await import('../src/logic/lang.js');
  setWords('mix');
  spoken.length = 0;
  replies.push({ heard: 'आज हम लोबिया और भिंडी बना रहे हैं' });
  start();
  await wait(900);
  assert.equal(show(talk.get().title), 'Lobiya aur bhindi?');
  assert.equal(show(talk.get().said), 'Aaj hum lobiya aur bhindi bana rahe hain');
  assert.ok(spoken.length && spoken.every((t) => !/[a-z]/i.test(t)), spoken.join(' | '));
  assert.ok(
    talk
      .get()
      .lines.map(show)
      .every((l) => !/[\u0900-\u097f]/.test(l)),
    talk.get().lines.map(show).join(),
  );
  const { when } = await import('../src/logic/dates.js'),
    { nameOf } = await import('../src/logic/words.js');
  assert.equal(when((await import('../src/logic/dates.js')).today()), 'aaj');
  assert.equal(nameOf({ name: 'Arhar dal' }), 'Arhar dal');
  setWords('en');
});
