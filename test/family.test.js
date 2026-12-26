import test from 'node:test';
import assert from 'node:assert/strict';
import { logMeal } from '../src/logic/rules.js';
import { apply, changes, fromRecords, toRecords } from '../src/logic/shared.js';
import {
  addPerson,
  deleteFamily,
  family,
  join,
  open,
  removePerson,
  signOut,
  startFamily,
} from '../src/state/family.js';
import { makeCopy, readCopy } from '../src/logic/copy.js';
import { toast } from '../src/state/save.js';
import * as store from '../src/state/store.js';

// A pretend phone memory and a pretend internet.
const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
  removeItem: (k) => memory.delete(k),
};
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

function internet(families = [], records = {}) {
  const net = { families, records, sent: [] };
  const mine = () => net.families.filter((f) => f.emails.includes(net.email));
  Object.assign(net, {
    watchPerson: (tell) => {
      net.arrive = (email) => {
        net.email = email;
        tell(email && { email, name: '' });
      };
    },
    watchFamilies: (_, tell) => {
      net.tellFamilies = (sure = true) => tell(mine(), sure);
      net.tellFamilies();
      return () => {};
    },
    watchRecords: (id, tell) => {
      net.tellRecords = () => tell(net.records[id], true);
      net.tellRecords();
      return () => {
        net.tellRecords = null;
      };
    },
    startFamily: async (email, name, all) => {
      net.families.push({ id: 'new', name, owner: email, emails: [email] });
      net.records.new = all;
      net.tellFamilies();
      return 'new';
    },
    send: async (id, list) => {
      net.sent.push(list);
      net.records[id] = apply(net.records[id], list);
    },
    addPerson: async (id, email) => {
      net.families = net.families.map((f) =>
        f.id === id ? { ...f, emails: [...f.emails, email] } : f,
      );
      net.tellFamilies();
    },
    deleteFamily: async (id) => {
      if (net.broken) throw new Error('failed');
      net.families = net.families.filter((f) => f.id !== id);
      delete net.records[id];
      net.tellFamilies();
    },
    removePerson: async (id, email) => {
      net.families = net.families.map((f) =>
        f.id === id ? { ...f, emails: f.emails.filter((e) => e !== email) } : f,
      );
      net.tellFamilies();
    },
  });
  return net;
}
const begin = async (net, email) => {
  memory.clear();
  store.leaveFamily();
  store.load();
  await open(async () => net);
  net.arrive(email);
};
const step = () => family.get().step;
const shared = () => ({
  id: 'f1',
  name: 'Test family',
  owner: 'a@x.in',
  emails: ['a@x.in', 'b@x.in'],
});
const household = () => {
  memory.clear();
  store.leaveFamily();
  return toRecords(logMeal(store.load(), '2026-12-20', ['rajma']));
};

test('someone new is asked to join or start, and starting keeps the meals on the phone', async () => {
  const net = internet();
  await begin(net, null);
  assert.equal(step(), 'signin');
  store.set(logMeal(store.get(), '2026-12-22', ['arhar']));
  net.arrive('a@x.in');
  assert.equal(step(), 'choose');
  await startFamily('Test family');
  assert.equal(step(), 'in');
  assert.deepEqual(store.get().days['2026-12-22'].dishes, ['arhar']);
});
test('someone who was added must choose to open the family', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  assert.equal(step(), 'choose');
  assert.equal(family.get().families[0].name, 'Test family');
  join('f1');
  assert.equal(step(), 'in');
  assert.ok(store.get().days['2026-12-20']);
  net.arrive('b@x.in');
  assert.equal(step(), 'in', 'the next time it opens by itself');
});
test('a change is sent, and a change from another phone is shown', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  join('f1');
  store.set(logMeal(store.get(), '2026-12-23', ['chole']));
  assert.deepEqual(
    net.sent.flat().map((c) => c.path.at(-1)),
    ['2026-12-23'],
  );
  const there = fromRecords(net.records.f1);
  net.records.f1 = apply(net.records.f1, changes(there, logMeal(there, '2026-12-24', ['kadhi'])));
  net.tellRecords();
  store.undo();
  assert.deepEqual(Object.keys(store.get().days).sort(), ['2026-12-20', '2026-12-24']);
});
test('the colour stays on the phone', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  join('f1');
  store.set({ ...store.get(), theme: 'navy' }, { undoable: false });
  assert.equal(store.get().theme, 'navy');
  assert.deepEqual(net.sent, []);
  assert.equal(JSON.parse(memory.get('next-meal')).theme, 'navy');
});
test('someone who is removed no longer sees the family meals', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  join('f1');
  await removePerson('b@x.in');
  assert.equal(step(), 'choose');
  assert.deepEqual(store.get().days, {});
});
test('without internet, a known phone does not think it was removed', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  join('f1');
  net.families = [];
  net.tellFamilies(false);
  assert.equal(step(), 'in');
});
test('adding someone checks the address', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'a@x.in');
  join('f1');
  assert.match(await addPerson('dadi'), /Check/);
  assert.match(await addPerson(' B@x.in '), /already/);
  assert.equal(await addPerson('Dadi@x.in'), '');
  assert.ok(family.get().family.emails.includes('dadi@x.in'));
});

test('deleting a family removes it, and a failed try leaves it open', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'a@x.in');
  join('f1');
  net.broken = true;
  assert.equal(await deleteFamily(), false);
  assert.equal(step(), 'in');
  assert.ok(store.get().days['2026-12-20']);
  net.broken = false;
  navigator.onLine = false;
  assert.equal(await deleteFamily(), false);
  navigator.onLine = true;
  assert.equal(net.families.length, 1);
  assert.equal(await deleteFamily(), true);
  assert.equal(step(), 'choose');
  assert.deepEqual(family.get().families, []);
  assert.deepEqual(store.get().days, {});
  assert.equal(memory.get('next-meal-family'), undefined);
  assert.match(toast.get().text, /was deleted/);
});

test('a copy put back in a family reaches everyone, and undo takes it back', async () => {
  const net = internet([shared()], { f1: household() });
  await begin(net, 'b@x.in');
  join('f1');
  const { household: old } = readCopy(makeCopy(store.get(), '2026-12-20'));
  store.set(logMeal(store.get(), '2026-12-21', ['chole']));
  store.set({ ...old, theme: 'turmeric' });
  assert.deepEqual(Object.keys(fromRecords(net.records.f1).days), ['2026-12-20']);
  store.undo();
  assert.deepEqual(Object.keys(fromRecords(net.records.f1).days), ['2026-12-20', '2026-12-21']);
});

test('signing out starts the app afresh even when it fails part way', async () => {
  const net = internet();
  await open(async () => ({
    ...net,
    allSent: async () => {},
    signOut: async () => {
      throw new Error('failed');
    },
  }));
  let reloaded = 0;
  globalThis.location = { hash: '', reload: () => reloaded++ };
  try {
    await signOut().catch(() => {});
  } finally {
    delete globalThis.location;
  }
  assert.equal(reloaded, 1);
});

test('meals that cannot be read are kept aside, and a full phone still opens', () => {
  const { setItem } = globalThis.localStorage;
  memory.set('next-meal', '{broken');
  assert.ok(store.load().dishes.length);
  assert.equal(memory.get('next-meal-unreadable'), '{broken');
  globalThis.localStorage.setItem = () => {
    throw new Error('full');
  };
  try {
    assert.ok(store.load().dishes.length);
  } finally {
    globalThis.localStorage.setItem = setItem;
    memory.clear();
  }
});
