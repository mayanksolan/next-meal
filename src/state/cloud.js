// Connects to Firebase: Google sign-in, and shared records that also work offline.
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  waitForPendingWrites,
} from 'firebase/firestore';
import { records } from './records.js';

export function connect(config) {
  const app = initializeApp(config),
    auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  return {
    ...records(db),
    watchPerson: (tell) =>
      onAuthStateChanged(auth, (u) =>
        tell(u && { email: u.email.toLowerCase(), name: u.displayName ?? '' }),
      ),
    signIn() {
      const google = new GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      return signInWithPopup(auth, google);
    },
    allSent: () => waitForPendingWrites(db),
    // Leaves none of the family's meals behind on this phone.
    async signOut() {
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {});
    },
  };
}
