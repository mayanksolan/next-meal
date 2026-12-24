// A pretend phone that never says it has finished speaking, and gives up listening too soon.
import test from 'node:test';
import assert from 'node:assert/strict';
const spoken = [], replies = []; let listens = 0;
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.speechSynthesis = { speaking: false, pending: false, getVoices: () => [], cancel() { this.speaking = false; }, speak(u) { spoken.push(u.text); this.speaking = true; setTimeout(() => { this.speaking = false; }, 300); } };
globalThis.SpeechRecognition = class {
  start() { listens++; const r = replies.shift(); if (r) setTimeout(() => { if (r.error) this.onerror(r); else this.onresult({ results: [[{ transcript: r.heard }]] }); this.onend(); }, 5); }
  abort() {}
};
globalThis.location = { hash: '#talk' };
const store = await import('../src/state/store.js'), { start, talk } = await import('../src/state/talk.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('it listens as soon as it goes quiet, listens again after a silence, and understands', async () => {
  replies.push({ error: 'no-speech' }, { heard: 'today we are making lobia and tomato aloo' });
  start(); await wait(900);
  assert.equal(listens, 3, 'the silence, the answer, and now the yes'); assert.equal(talk.get().status, 'listening'); assert.equal(talk.get().title, 'Lobiya and tomato aloo?');
  assert.doesNotMatch(spoken[0], /not saved/i); assert.ok(spoken[0].length < 110, spoken[0]);
  assert.deepEqual(store.get().days, {});
});
test('a microphone taken by a call is explained, and the mic still works after', async () => {
  replies.push({ error: 'aborted' }); start(); await wait(900);
  assert.equal(talk.get().status, 'idle'); assert.match(talk.get().problem, /A call or another app/);
  const before = listens; replies.push({ heard: 'stop' }); start(); await wait(900); assert.equal(listens, before + 1);
});
