// Reads and writes families in Firestore. Who may do so is decided by firestore.rules.
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  FieldPath,
  getDocsFromServer,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

export function records(db) {
  const family = (id) => doc(db, 'families', id),
    record = (id, name) => doc(db, 'families', id, 'data', name);
  // `sure` is false while only this phone's own copy has been read.
  const watch = (source, make, tell, fail) =>
    onSnapshot(
      source,
      { includeMetadataChanges: true },
      (r) => tell(make(r), !r.metadata.fromCache),
      fail,
    );
  return {
    watchFamilies: (email, tell, fail) =>
      watch(
        query(collection(db, 'families'), where('emails', 'array-contains', email)),
        (r) => r.docs.map((d) => ({ id: d.id, ...d.data() })),
        tell,
        fail,
      ),
    watchRecords: (id, tell, fail) =>
      watch(
        collection(db, 'families', id, 'data'),
        (r) => Object.fromEntries(r.docs.map((d) => [d.id, d.data()])),
        tell,
        fail,
      ),
    async startFamily(email, name, all) {
      const batch = writeBatch(db),
        ref = doc(collection(db, 'families'));
      batch.set(ref, { name, owner: email, emails: [email] });
      for (const [k, v] of Object.entries(all)) batch.set(record(ref.id, k), v);
      await batch.commit();
      return ref.id;
    },
    send(id, list) {
      const batch = writeBatch(db),
        by = new Map();
      for (const {
        path: [name, ...path],
        value,
      } of list) {
        const one = by.get(name) ?? by.set(name, { data: {}, fields: [] }).get(name);
        let at = one.data;
        for (const k of path.slice(0, -1)) at = at[k] ??= {};
        at[path.at(-1)] = value === undefined ? deleteField() : value;
        one.fields.push(new FieldPath(...path));
      }
      for (const [name, { data, fields }] of by)
        batch.set(record(id, name), data, { mergeFields: fields });
      return batch.commit();
    },
    // Everything at once, and only with internet: a transaction is never kept for later.
    async deleteFamily(id) {
      const all = await getDocsFromServer(collection(db, 'families', id, 'data'));
      await runTransaction(db, async (t) => {
        for (const d of all.docs) t.delete(d.ref);
        t.delete(family(id));
      });
    },
    addPerson: (id, email) => updateDoc(family(id), { emails: arrayUnion(email) }),
    removePerson: (id, email) => updateDoc(family(id), { emails: arrayRemove(email) }),
  };
}
