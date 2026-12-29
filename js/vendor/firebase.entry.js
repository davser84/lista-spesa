// What js/vendor/firebase.js contains. To rebuild it, see README.md.
export { initializeApp } from 'firebase/app';
export {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from 'firebase/auth';
export {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, memoryLocalCache,
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch,
  disableNetwork, enableNetwork, waitForPendingWrites, terminate, clearIndexedDbPersistence
} from 'firebase/firestore';
