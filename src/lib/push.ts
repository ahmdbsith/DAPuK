import { auth } from "@/lib/firebase/auth";

const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
const API_URL = "/api/notifications";
const PUSH_OPTOUT_KEY = "dapuk_push_optout_v1";

function isPushOptedOut() {
  try { return localStorage.getItem(PUSH_OPTOUT_KEY) === "1"; } catch { return false; }
}

function setPushOptedOut(value: boolean) {
  try {
    if (value) localStorage.setItem(PUSH_OPTOUT_KEY, "1");
    else localStorage.removeItem(PUSH_OPTOUT_KEY);
  } catch { /* storage unavailable */ }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

async function getAuthToken(): Promise<string> {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Sesi login tidak tersedia. Silakan masuk ulang.");
  return token;
}

async function call(action: string, body?: unknown) {
  const token = await getAuthToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null) as { error?: string; message?: string; ok?: boolean; sent?: number } | null;
    if (!response.ok) throw new Error(data?.message || data?.error || `Gagal mengatur notifikasi (HTTP ${response.status})`);
    return data;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Server notifikasi tidak merespons. Coba lagi.");
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

export function isPushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function getPushPermissionState(): Promise<NotificationPermission | "unsupported"> {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

export async function activatePush() {
  setPushOptedOut(false);
  if (!vapidPublicKey) {
    throw new Error("VAPID public key belum dikonfigurasi (VITE_VAPID_PUBLIC_KEY).");
  }
  if (!isPushSupported()) {
    throw new Error("Browser ini tidak mendukung Web Push.");
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(permission === "denied"
      ? "Izin notifikasi diblokir. Izinkan notifikasi dari pengaturan browser."
      : "Izin notifikasi belum diberikan.");
  }

  const registration = (await navigator.serviceWorker.getRegistration()) ?? await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const ready = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("Service worker belum siap. Muat ulang halaman lalu coba lagi.")), 10000)),
  ]);

  const existing = await ready.pushManager.getSubscription();
  const subscription = existing ?? await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey).buffer as ArrayBuffer,
  });

  await call("subscribe", { subscription: subscription.toJSON() });
  return subscription;
}

/**
 * Dipanggil otomatis tepat setelah login berhasil.
 * Meminta izin notifikasi sekali, lalu mendaftarkan perangkat bila diizinkan.
 * Best-effort: kegagalan tidak boleh menghalangi proses masuk.
 */
export async function autoActivatePush(): Promise<NotificationPermission | "unsupported" | "error"> {
  if (!vapidPublicKey || !isPushSupported() || isPushOptedOut()) return "unsupported";
  try {
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (permission !== "granted") return permission;
    await activatePush();
    return "granted";
  } catch {
    return "error";
  }
}

export async function deactivatePush() {
  setPushOptedOut(true);
  if (!isPushSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    await call("unsubscribe", { endpoint: subscription.endpoint }).catch(() => undefined);
    await subscription.unsubscribe().catch(() => undefined);
  }
}

export async function testPush() {
  return call("test");
}

export async function sendPushToUser(payload: { userId: string; title: string; body: string; url?: string; tag?: string }) {
  return call("send", payload);
}
