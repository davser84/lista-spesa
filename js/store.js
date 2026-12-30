// Sign-in and the shared list. The rest of the app talks to Firebase only through this file.
import {
  initializeApp,
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, memoryLocalCache,
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch,
  disableNetwork, enableNetwork, waitForPendingWrites, terminate, clearIndexedDbPersistence
} from './vendor/firebase.js';
import { firebaseConfig } from './firebase-config.js';
import { itemId, changed, askedBy, unsigned } from './logic.js';

export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let auth;
let db;
let onFailedWrite;

const ref = (id) => doc(db, 'items', id);

// The shops, the order of the departments and the names of the people travel with the items, in a document of
// their own: { shops: { dm: { name, at, depts, gone } }, depts, people: { uid: { name, at } } }. `at` is when it was
// added: the first shop is the main one. The `depts` outside are for the shops where nobody has arranged them yet.
// No item can have this id: theirs are made of letters, digits and hyphens.
const SETUP = '_order';

// `onUser` gets the signed-in user, or null, now and whenever it changes.
export function start(onUser) {
  const app = initializeApp(firebaseConfig);
  openWithSavedSignIn(() => {
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    return auth.authStateReady();
  });
  // Opened from the Home Screen, the app keeps a copy of the list on the phone: it opens without a
  // network, and changes made then are sent later. A plain browser tab leaves no copy behind.
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  // `useFetchStreams: false`: Firebase then receives changes in the older way. In the newer one, Safari 26.4 to 27.2 holds
  // back the end of what has arrived until something else does, and the other person's changes show up late, even by
  // half a minute (firebase-js-sdk, issue 9789).
  db = initializeFirestore(app, {
    useFetchStreams: false,
    localCache: installed
      ? persistentLocalCache({ tabManager: persistentSingleTabManager({ forceOwnership: true }) })
      : memoryLocalCache()
  });
  onAuthStateChanged(auth, onUser);
  reconnectWhenBack();
}

// The list must appear at once, also where the signal is weak. At start-up Firebase checks the saved
// sign-in online first, and with a network that does not answer it waits up to 30 seconds. So until the
// saved sign-in has been read, those calls get "no network": Firebase then keeps the sign-in it has, and
// renews it right after, as it does for an app opened offline.
function openWithSavedSignIn(signIn) {
  const realFetch = window.fetch;
  window.fetch = (url, ...rest) =>
    /^https:\/\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(url)
      ? Promise.reject(new TypeError('Start-up: using the saved sign-in'))
      : realFetch(url, ...rest);
  signIn().finally(() => { window.fetch = realFetch; });
}

// iOS drops the connection of an app in the background without telling it. A new connection as soon as
// the app is back on the screen brings in the other person's changes at once.
function reconnectWhenBack() {
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
    } else if (Date.now() - hiddenAt > 3000) {
      disableNetwork(db);
      enableNetwork(db);
    }
  });
}

export const signIn = (email, password) => signInWithEmailAndPassword(auth, email, password);

// Signs out and removes the list from this phone. Answers false, and does nothing, if some changes
// have not reached the server yet: they would be lost.
export async function leave() {
  const sent = await Promise.race([
    waitForPendingWrites(db).then(() => true),
    new Promise((resolve) => setTimeout(resolve, 4000, false))
  ]);
  if (!sent) return false;
  await signOut(auth);
  await terminate(db);
  await clearIndexedDbPersistence(db);
  return true;
}

// Calls `onList` with the whole list now and at every change, on this phone or on the other one.
// shops: none, if there is one list for everything; order: the departments as somebody arranged them, if anybody has;
// people: the names by account, of those who have given one;
// fresh: false while this is the copy saved on the phone; pending: some changes are still to be sent.
// `onError`: the list cannot be read; `onRefused`: one change was refused and has been taken back.
export function watchList(onList, onError, onRefused) {
  onFailedWrite = onRefused;
  return onSnapshot(collection(db, 'items'), { includeMetadataChanges: true }, (snap) => {
    const setup = snap.docs.find((d) => d.id === SETUP)?.data() ?? {};
    onList({
      items: snap.docs.filter((d) => d.id !== SETUP).map((d) => ({ note: '', since: 0, dept: '', shop: '', by: '', boughtBy: '', boughtAt: 0, ...d.data(), id: d.id })),
      shops: Object.entries(setup.shops ?? {}).filter(([, s]) => !s.gone).map(([id, s]) => ({ id, ...s })).sort((a, b) => a.at - b.at),
      order: setup.depts,
      people: setup.people ?? {},
      fresh: !snap.metadata.fromCache,
      pending: snap.metadata.hasPendingWrites
    });
  }, onError);
}

// Changes show at once on this phone, so nobody waits for them: offline they would never "finish".
function save(write) {
  write.catch((e) => {
    // The other person deleted the item in the meantime: nothing left to change.
    if (e.code !== 'not-found') onFailedWrite(e);
  });
}

// by: the account of who put it on the list, at `since`; boughtBy: of who ticked it, at `boughtAt`.
const fields = ({ name, note = '', needed, since = 0, dept = '', shop, by = '', boughtBy = '', boughtAt = 0 }) =>
  ({ name, note, needed, since, dept, by, boughtBy, boughtAt, ...(shop && { shop }) });

const me = () => auth.currentUser.uid;

// What changes in an item put on the list now. A new one goes to its shop, one already known stays where it is.
function onTheList({ name, shop, isNew, ...item }, now = Date.now()) {
  return { name, needed: true, since: now, by: askedBy(item, me(), now), ...(isNew && shop && { shop }) };
}

// Puts an item on the list. If the other person has just deleted it, it is created again.
export const need = (item) => save(setDoc(ref(item.id), onTheList(item), { merge: true }));

export const sign = (items) => unsigned(items, me()).forEach(({ id }) => save(updateDoc(ref(id), { by: me() })));

export const bought = ({ id }) => save(updateDoc(ref(id), { needed: false, boughtBy: me(), boughtAt: Date.now() }));

export const remove = ({ id }) => save(deleteDoc(ref(id)));

// Undo of a deletion: the item exactly as it was.
export const restore = (item) => save(setDoc(ref(item.id), fields(item)));

// Undo of a tick, or of "back on the list": just that, not a note written by the other person meanwhile.
export const putBack = ({ id, name, needed, since, by }) =>
  save(setDoc(ref(id), { name, needed, since, by }, { merge: true }));

export function edit(item, { name, note, dept, shop }) {
  const id = itemId(name);
  if (id === item.id) {
    const change = changed(item, { name, note, dept, shop });
    if (Object.keys(change).length) save(updateDoc(ref(id), change));
    return;
  }
  // A new name is a new id, so a new document in place of the old one.
  const batch = writeBatch(db);
  batch.delete(ref(item.id));
  batch.set(ref(id), fields({ ...item, name, note, dept, shop }));
  save(batch.commit());
}

// Only the given fields of that shop, so that two changes made at the same moment both stay. A deleted shop is
// just marked: added again, it finds its items and its departments as they were.
const saveShop = (id, fields) => save(setDoc(ref(SETUP), { shops: { [id]: fields } }, { merge: true }));
export const addShop = ({ id, name }) => saveShop(id, { name, at: Date.now(), gone: false });
export const renameShop = ({ id }, name) => saveShop(id, { name });
export const removeShop = ({ id }) => saveShop(id, { gone: true });
export const saveShopOrder = ({ id }, depts) => saveShop(id, { depts });
export const saveOrder = (depts) => save(setDoc(ref(SETUP), { depts }, { merge: true }));

// The name of who is using this phone. `known`: they had one already.
export const saveName = (name, known) =>
  save(setDoc(ref(SETUP), { people: { [me()]: { name, ...(!known && { at: Date.now() }) } } }, { merge: true }));

// Many items at once, on the list or, new ones, straight among those already bought: nobody has asked for them yet.
export function addAll(list, needed) {
  const now = Date.now(); // the same for all: in the list they are then by name
  for (let i = 0; i < list.length; i += 400) {
    const batch = writeBatch(db);
    list.slice(i, i + 400).forEach((item) =>
      batch.set(ref(item.id), needed ? onTheList(item, now) : { name: item.name, needed, since: 0, ...(item.shop && { shop: item.shop }) }, { merge: true }));
    save(batch.commit());
  }
}
