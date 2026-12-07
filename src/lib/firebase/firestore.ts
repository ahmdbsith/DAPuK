import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  type DocumentData,
} from "firebase/firestore";
import { firebaseApp, isFirebaseConfigured } from "./config";

// Cache IndexedDB (multi-tab) agar hemat baca & tetap responsif/offline-friendly.
export const db = (() => {
  if (!isFirebaseConfigured || !firebaseApp) return null;
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    // Fallback bila sudah terinisialisasi / browser tidak mendukung persistence.
    try {
      return getFirestore(firebaseApp);
    } catch {
      return null;
    }
  }
})();

export function ensureDb() {
  if (!db) throw new Error("Firebase belum dikonfigurasi.");
  return db;
}

export async function getCollection<T = DocumentData>(name: string): Promise<(T & { id: string })[]> {
  const snap = await getDocs(collection(ensureDb(), name));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

export async function getCollectionByField<T = DocumentData>(name: string, field: string, value: unknown): Promise<(T & { id: string })[]> {
  const q = query(collection(ensureDb(), name), where(field, "==", value as any));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

export async function getDocById<T = DocumentData>(name: string, id: string): Promise<(T & { id: string }) | null> {
  const snap = await getDoc(doc(ensureDb(), name, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as T) };
}

export async function upsertDoc<T extends Record<string, unknown>>(name: string, id: string, data: T) {
  await setDoc(doc(ensureDb(), name, id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
  return id;
}

export async function createDoc<T extends Record<string, unknown>>(name: string, data: T) {
  const ref = await addDoc(collection(ensureDb(), name), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}

export async function patchDoc<T extends Record<string, unknown>>(name: string, id: string, data: T) {
  await updateDoc(doc(ensureDb(), name, id), { ...data, updatedAt: serverTimestamp() });
}

export async function removeDoc(name: string, id: string) {
  await deleteDoc(doc(ensureDb(), name, id));
}

export { serverTimestamp, query, where, orderBy, limit, collection, onSnapshot };
