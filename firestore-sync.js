import { db } from './firebase-config.js';
import { collection, onSnapshot, setDoc, doc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import * as idb from './idb.js';

// on load, start listeners to mirror Firestore into IndexedDB
const stores = ['workLogs','sites','tasks','events','materials','cuttingList'];
stores.forEach(store => {
  try {
    const q = collection(db, store.toLowerCase());
    onSnapshot(q, async (snap) => {
      // replace store items with latest snapshot
      // simple approach: clear store then write snapshot
      await idb.clearStore(store);
      for (const d of snap.docs) {
        const data = d.data();
        data.id = d.id;
        await idb.putItem(store, data);
      }
      // dispatch an event so UI can refresh
      window.dispatchEvent(new CustomEvent('mcb-store-updated', {detail:{store}}));
    });
  } catch (e) { console.warn('listen error', e); }
});

// push local store to Firestore (upsert using setDoc with id preserved)
import { setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export async function pushStoreToFirestore(storeName){
  const items = await idb.getAll(storeName);
  for(const it of items){
    try{
      await setDoc(doc(db, storeName.toLowerCase(), it.id), it);
    }catch(e){ console.warn('push error', e); }
  }
}
// helper to push single item
export async function pushItem(storeName, item){
  try{
    await setDoc(doc(db, storeName.toLowerCase(), item.id), item);
  }catch(e){ console.warn('push item error', e); }
}
