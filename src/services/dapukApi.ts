import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getCollection, getDocById, upsertDoc, createDoc, patchDoc, removeDoc, db, collection, onSnapshot, query, where, orderBy, limit } from "@/lib/firebase/firestore";
import type { Disposisi, UserProfile, ActivityLog, UserRole } from "@/types";

/**
 * Service DAPuK (Firestore).
 * Sumber data produksi: Firebase Firestore.
 */

export const DAPUK_COLLECTIONS = {
  DISPOSISI: "dapuk_disposisi",
  USERS: "dapuk_users",
  ACTIVITIES: "dapuk_activities",
  SURAT_KELUAR: "dapuk_surat_keluar",
} as const;

export function canUseFirebase() {
  return isFirebaseConfigured;
}

export async function fetchDisposisi(): Promise<Disposisi[]> {
  return getCollection<Disposisi>(DAPUK_COLLECTIONS.DISPOSISI);
}

export async function fetchDisposisiById(id: string): Promise<Disposisi | null> {
  return getDocById<Disposisi>(DAPUK_COLLECTIONS.DISPOSISI, id);
}

export async function saveDisposisi(d: Disposisi): Promise<void> {
  const definedFields = Object.fromEntries(Object.entries(d).filter(([, value]) => value !== undefined));
  await upsertDoc(DAPUK_COLLECTIONS.DISPOSISI, d.id, definedFields);
}

export async function patchDisposisi(id: string, data: Partial<Disposisi>): Promise<void> {
  await patchDoc(DAPUK_COLLECTIONS.DISPOSISI, id, data as Record<string, unknown>);
}

export async function fetchUsers(): Promise<UserProfile[]> {
  return getCollection<UserProfile>(DAPUK_COLLECTIONS.USERS);
}

export async function fetchActivities(): Promise<ActivityLog[]> {
  return getCollection<ActivityLog>(DAPUK_COLLECTIONS.ACTIVITIES);
}

export async function createActivity(a: Omit<ActivityLog, "id"> & { id?: string }): Promise<void> {
  if (a.id) {
    await upsertDoc(DAPUK_COLLECTIONS.ACTIVITIES, a.id, a as unknown as Record<string, unknown>);
    return;
  }
  await createDoc(DAPUK_COLLECTIONS.ACTIVITIES, a as unknown as Record<string, unknown>);
}

export function subscribeDisposisi(
  onChange: (items: Disposisi[]) => void,
  onError?: (err: unknown) => void,
  role?: UserRole,
  userId?: string,
) {
  if (!db) return () => {};
  const disposisiCollection = collection(db, DAPUK_COLLECTIONS.DISPOSISI);
  const source = role === "PIC"
    ? userId
      ? query(disposisiCollection, where("picId", "==", userId))
      : null
    : disposisiCollection;
  if (!source) return () => {};
  return onSnapshot(source, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Disposisi, "id">) })) as Disposisi[];
    onChange(items);
  }, (err) => onError?.(err));
}

export function subscribeUsers(onChange: (items: UserProfile[]) => void, onError?: (err: unknown) => void) {
  if (!db) return () => {};
  return onSnapshot(collection(db, DAPUK_COLLECTIONS.USERS), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, "id">) })) as UserProfile[];
    onChange(items);
  }, (err) => onError?.(err));
}

export function subscribeActivities(
  onChange: (items: ActivityLog[]) => void,
  onError?: (err: unknown) => void,
  role?: UserRole,
  userId?: string,
) {
  if (!db) return () => {};
  const activities = collection(db, DAPUK_COLLECTIONS.ACTIVITIES);
  if (role === "PIC" && !userId) return () => {};

  // PIC hanya memuat aktivitas sendiri; Admin/Pimpinan dapat memantau seluruh aktivitas.
  // Query PIC sengaja tanpa orderBy agar tidak bergantung composite index (mencegah error berkala),
  // lalu diurutkan di sisi klien.
  const activityQuery = role === "PIC"
    ? query(activities, where("userId", "==", userId!), limit(200))
    : query(activities, orderBy("timestamp", "desc"), limit(200));

  return onSnapshot(activityQuery, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, "id">) })) as ActivityLog[];
    items.sort((a, b) => String(b.timestamp ?? "").localeCompare(String(a.timestamp ?? "")));
    onChange(items);
  }, (err) => onError?.(err));
}


export async function fetchSuratKeluar<T = Record<string, unknown>>(): Promise<T[]> {
  return getCollection<T>(DAPUK_COLLECTIONS.SURAT_KELUAR);
}

export async function saveSuratKeluar<T extends { id: string }>(item: T): Promise<void> {
  await upsertDoc(DAPUK_COLLECTIONS.SURAT_KELUAR, item.id, item as unknown as Record<string, unknown>);
}

export async function deleteSuratKeluar(id: string): Promise<void> {
  await removeDoc(DAPUK_COLLECTIONS.SURAT_KELUAR, id);
}

export function subscribeSuratKeluar<T = Record<string, unknown>>(onChange: (items: T[]) => void, onError?: (err: unknown) => void) {
  if (!db) return () => {};
  return onSnapshot(collection(db, DAPUK_COLLECTIONS.SURAT_KELUAR), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, "id">) })) as T[];
    onChange(items);
  }, (err) => onError?.(err));
}
