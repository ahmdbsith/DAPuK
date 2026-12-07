import { initializeApp, getApps, cert, applicationDefault, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import webpush from "web-push";

export type PushSubscriptionRecord = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  uid: string;
  updatedAt?: unknown;
  createdAt?: unknown;
};

function readServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
  }
}

function getAdminApp(): App {
  if (getApps().length) return getApps()[0]!;
  const sa = readServiceAccount();
  if (sa) {
    return initializeApp({ credential: cert(sa), projectId: sa.project_id || process.env.FIREBASE_PROJECT_ID });
  }
  return initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID });
}

export function sdk() {
  const app = getAdminApp();
  return { auth: getAuth(app), db: getFirestore(app) };
}

export function vapidReady() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function configureWebPush() {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@ponorogo.go.id",
    process.env.VAPID_PUBLIC_KEY || "",
    process.env.VAPID_PRIVATE_KEY || "",
  );
}

export async function verify(req: { headers: Record<string, string | string[] | undefined> }) {
  const value = req.headers.authorization;
  const token = typeof value === "string" && value.startsWith("Bearer ") ? value.slice(7) : "";
  if (!token) throw new Error("unauthorized");
  return sdk().auth.verifyIdToken(token);
}

function subDocId(endpoint: string) {
  return Buffer.from(endpoint).toString("base64url").slice(0, 120);
}

export async function saveSubscription(uid: string, sub: Omit<PushSubscriptionRecord, "uid">) {
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) throw new Error("invalid subscription");
  const ref = sdk().db.collection("pushSubscriptions").doc(subDocId(sub.endpoint));
  await ref.set({
    ...sub,
    uid,
    updatedAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { ok: true };
}

export async function removeSubscription(uid: string, endpoint: string) {
  if (!endpoint) return { ok: true };
  const ref = sdk().db.collection("pushSubscriptions").doc(subDocId(endpoint));
  const snap = await ref.get();
  if (snap.exists && snap.data()?.uid === uid) await ref.delete();
  return { ok: true };
}

type PushPayload = {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
};

export async function sendPush(payload: PushPayload, filter?: (s: PushSubscriptionRecord) => boolean) {
  if (!vapidReady()) return { sent: 0, skipped: true, reason: "vapid_not_configured" as const };
  configureWebPush();
  const snap = await sdk().db.collection("pushSubscriptions").get();
  let sent = 0;
  let failed = 0;
  await Promise.all(snap.docs.map(async (d) => {
    const s = d.data() as PushSubscriptionRecord;
    if (filter && !filter(s)) return;
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: s.keys } as webpush.PushSubscription,
        JSON.stringify({
          notification: { title: payload.title || "DAPuK", body: payload.body || "Ada pembaruan baru." },
          url: payload.url || "/",
          tag: payload.tag || "dapuk-notification",
          data: { url: payload.url || "/", ...(payload.data || {}) },
        }),
      );
      sent++;
    } catch (e: unknown) {
      failed++;
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await d.ref.delete().catch((): void => undefined);
      }
    }
  }));
  return { sent, failed, skipped: false as const };
}

export async function sendPushToUser(uid: string, payload: PushPayload) {
  return sendPush(payload, (s) => s.uid === uid);
}
