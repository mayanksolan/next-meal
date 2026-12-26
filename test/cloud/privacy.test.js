// Runs against Google's Firestore emulator with firestore.rules: `npm run test:privacy`.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  setLogLevel,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DISHES, SETTINGS } from '../../src/logic/dishes.js';
import { logMeal } from '../../src/logic/rules.js';
import { changes, fromRecords, toRecords } from '../../src/logic/shared.js';
import { records } from '../../src/state/records.js';

setLogLevel('silent');
const apps = [];
function phone(email, verified = true) {
  const app = initializeApp({ projectId: 'demo-next-meal' }, `phone${apps.length}`),
    db = getFirestore(app);
  connectFirestoreEmulator(
    db,
    '127.0.0.1',
    8080,
    email ? { mockUserToken: { sub: email.toLowerCase(), email, email_verified: verified } } : {},
  );
  apps.push(app);
  return { db, ...records(db) };
}
after(() => Promise.all(apps.map(deleteApp)));
const refused = (p) => assert.rejects(p, (e) => e.code === 'permission-denied');
const until = (start, ok) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Waited too long')), 8000);
    const stop = start((value, sure) => {
      if (ok(value, sure)) {
        clearTimeout(timer);
        setTimeout(() => stop());
        resolve(value);
      }
    }, reject);
  });
const home = () => ({
  version: 5,
  dishes: structuredClone(DISHES),
  settings: SETTINGS,
  days: {},
  pins: {},
  extras: {},
  away: {},
  skips: {},
  veg: [],
});

const papa = phone('papa@x.in'),
  mummy = phone('Mummy@x.in'),
  stranger = phone('stranger@x.in'),
  nobody = phone(null),
  fake = phone('papa@x.in', false);
const id = await papa.startFamily('papa@x.in', 'Test family', toRecords(home()));
const family = (p) => doc(p.db, 'families', id),
  dishes = (p) => doc(p.db, 'families', id, 'data', 'dishes');

test('strangers, signed-out visitors and unverified emails see and change nothing', async () => {
  for (const p of [stranger, nobody, fake, mummy]) {
    await refused(getDoc(family(p)));
    await refused(getDoc(dishes(p)));
    await refused(getDocs(collection(p.db, 'families', id, 'data')));
    await refused(getDocs(collection(p.db, 'families')));
    await refused(updateDoc(dishes(p), { items: {} }));
    await refused(p.addPerson(id, 'stranger@x.in'));
  }
});
test('nobody can look for another person’s families', async () =>
  refused(
    until(
      (tell, fail) => stranger.watchFamilies('papa@x.in', tell, fail),
      () => true,
    ),
  ));
test('a stranger cannot let themselves in while saving', async () => {
  const batch = writeBatch(stranger.db);
  batch.update(family(stranger), { emails: ['papa@x.in', 'stranger@x.in'] });
  batch.update(dishes(stranger), { items: {} });
  await refused(batch.commit());
});
test('a family can only be started in your own name', async () => {
  await refused(
    setDoc(doc(stranger.db, 'families', 'bad1'), {
      name: 'X',
      owner: 'papa@x.in',
      emails: ['papa@x.in'],
    }),
  );
  await refused(
    setDoc(doc(stranger.db, 'families', 'bad2'), {
      name: 'X',
      owner: 'stranger@x.in',
      emails: ['stranger@x.in', 'papa@x.in'],
    }),
  );
  await refused(
    setDoc(doc(stranger.db, 'families', 'bad3'), {
      name: 'X',
      owner: 'stranger@x.in',
      emails: ['stranger@x.in'],
      more: 1,
    }),
  );
});
test('someone who is added finds the family, and both phones see each other’s meals', async () => {
  await papa.addPerson(id, 'mummy@x.in');
  const [found] = await until(
    (tell, fail) => mummy.watchFamilies('mummy@x.in', tell, fail),
    (l) => l.length,
  );
  assert.equal(found.name, 'Test family');
  const s = home(),
    full = (r) => r.dishes && r.home;
  const seenByPapa = until(
    (tell, fail) => papa.watchRecords(id, tell, fail),
    (r) => full(r) && Object.keys(fromRecords(r).days).length === 2,
  );
  await Promise.all([
    papa.send(id, changes(s, logMeal(s, '2026-12-24', ['arhar', 'gobi-aloo']))),
    mummy.send(id, changes(s, logMeal(s, '2026-12-23', ['rajma']))),
  ]);
  assert.deepEqual(fromRecords(await seenByPapa).days['2026-12-23'].dishes, ['rajma']);
  const seenByMummy = await until(
    (tell, fail) => mummy.watchRecords(id, tell, fail),
    (r, sure) => sure && full(r),
  );
  assert.deepEqual(fromRecords(seenByMummy).days['2026-12-24'].dishes, ['arhar', 'gobi-aloo']);
});
test('undo and removing a vegetable work on the shared records', async () => {
  const s = home(),
    more = {
      ...logMeal(s, '2026-12-22', ['chole'], false, 'dinner'),
      veg: [{ name: 'gobi', date: '2026-12-22' }],
    };
  await mummy.send(id, changes(s, more));
  await mummy.send(id, changes(more, s));
  const now = fromRecords(
    await until(
      (tell, fail) => papa.watchRecords(id, tell, fail),
      (r, sure) => sure && r['2026-12'] && !r['2026-12'].days['2026-12-22'] && !r.home.veg?.gobi,
    ),
  );
  assert.deepEqual(Object.keys(now.days).sort(), ['2026-12-23', '2026-12-24']);
  assert.equal(now.dishes.length, DISHES.length);
});
test('someone who was added cannot remove others, take over, or delete', async () => {
  await refused(mummy.removePerson(id, 'papa@x.in'));
  await refused(updateDoc(family(mummy), { owner: 'mummy@x.in' }));
  await refused(deleteDoc(family(mummy)));
  await refused(deleteDoc(dishes(mummy)));
  await refused(setDoc(doc(mummy.db, 'families', id, 'data', 'junk'), { a: 1 }));
  await mummy.addPerson(id, 'dadi@x.in');
  await refused(mummy.removePerson(id, 'dadi@x.in'));
});
test('someone who is removed loses access straight away', async () => {
  await papa.removePerson(id, 'mummy@x.in');
  await refused(getDocs(collection(mummy.db, 'families', id, 'data')));
  await refused(updateDoc(dishes(mummy), { items: {} }));
});
test('only the person who started a family can delete it, and nothing is left behind', async () => {
  await papa.addPerson(id, 'mummy@x.in');
  await refused(mummy.deleteFamily(id));
  await refused(stranger.deleteFamily(id));
  await refused(deleteDoc(dishes(mummy)));
  const other = await stranger.startFamily('stranger@x.in', 'Other', toRecords(home()));
  await refused(papa.deleteFamily(other));
  await papa.deleteFamily(id);
  assert.ok((await getDoc(doc(stranger.db, 'families', other, 'data', 'dishes'))).exists());
  await refused(getDoc(dishes(papa)));
  // A phone that was offline cannot bring part of it back.
  await refused(mummy.send(id, changes(home(), logMeal(home(), '2026-12-25', ['rajma']))));
  const left = await until(
    (tell, fail) => mummy.watchFamilies('mummy@x.in', tell, fail),
    (_, sure) => sure,
  );
  assert.deepEqual(left, []);
});
