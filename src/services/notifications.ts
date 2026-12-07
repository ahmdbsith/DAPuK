import { collection, onSnapshot, query, where, limit, type Unsubscribe } from "firebase/firestore";
import { db, patchDoc, upsertDoc, removeDoc } from "@/lib/firebase/firestore";

export type DapukNotification = {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: "INFO" | "WARNING" | "SUCCESS" | "ERROR";
  route?: string;
  readAt?: string | null;
  createdAt?: unknown;
};

export function subscribeNotifications(userId: string, onChange: (items: DapukNotification[]) => void, onError?: (error: Error) => void): Unsubscribe {
  if (!db || !userId) return () => undefined;
  const q = query(collection(db, "dapuk_notifications"), where("userId", "==", userId), limit(50));
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<DapukNotification, "id">) }));
    items.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
    onChange(items);
  }, onError);
}


export async function markNotificationRead(id: string): Promise<void> {
  if (!db || !id) return;
  await patchDoc("dapuk_notifications", id, { readAt: new Date().toISOString() });
}

export async function markNotificationUnread(id: string): Promise<void> {
  if (!db || !id) return;
  await patchDoc("dapuk_notifications", id, { readAt: null });
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => markNotificationRead(id).catch(() => {})));
}

export async function deleteNotification(id: string): Promise<void> {
  if (!db || !id) return;
  await removeDoc("dapuk_notifications", id);
}


async function triggerPushBestEffort(input: { userId: string; title: string; description: string; route?: string; dedupeKey?: string }) {
  try {
    const { sendPushToUser } = await import("@/lib/push");
    await sendPushToUser({
      userId: input.userId,
      title: input.title,
      body: input.description,
      url: input.route || "/dashboard",
      tag: input.dedupeKey || "dapuk-notification",
    });
  } catch {
    // Push bersifat best-effort; notifikasi in-app Firestore tetap tersimpan.
  }
}

export async function createNotification(input: { userId: string; title: string; description: string; type: "INFO" | "WARNING" | "SUCCESS" | "ERROR"; route?: string; dedupeKey?: string; }): Promise<void> {
  if (!db || !input.userId) return;
  const id = input.dedupeKey || `ntf-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  await upsertDoc("dapuk_notifications", id, {
    userId: input.userId,
    title: input.title,
    description: input.description,
    type: input.type,
    route: input.route ?? "/dashboard",
    readAt: null,
    createdAt: new Date().toISOString(),
  });
  void triggerPushBestEffort(input);
}
