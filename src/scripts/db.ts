// Entries live in IndexedDB on this device, never on a server.
import type { Entry } from './logic';

let opening: Promise<IDBDatabase> | null = null;
const open = () => opening ||= new Promise<IDBDatabase>((ok, fail) => {
  const r = indexedDB.open('hisaab', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('entries', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { opening = null; fail(r.error); };
});
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction('entries', mode);
  const req = work(tx.objectStore('entries'));
  return new Promise((ok, fail) => {
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}
export const all = () => run<Entry[]>('readonly', s => s.getAll());
export const put = (e: Entry) => run('readwrite', s => s.put(e));
export const remove = (id: string) => run('readwrite', s => s.delete(id));
export const clear = () => run('readwrite', s => s.clear());
