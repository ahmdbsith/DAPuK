import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, updatePassword, type User } from "firebase/auth";
import { firebaseApp, isFirebaseConfigured } from "./config";

export const auth = isFirebaseConfigured && firebaseApp ? getAuth(firebaseApp) : null;
export const authPersistenceReady = auth ? setPersistence(auth, browserLocalPersistence).catch(() => undefined) : Promise.resolve();

export function listenAuth(cb: (user: User | null) => void) {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

const AUTH_USERNAME_DOMAIN = "dapuk.sampung";

export async function loginFirebase(username: string, password: string) {
  if (!auth) throw new Error("Firebase Auth belum dikonfigurasi.");
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = normalizedUsername.includes("@") ? normalizedUsername : `${normalizedUsername}@${AUTH_USERNAME_DOMAIN}`;
  if (!normalizedEmail || !password || password.length > 256) throw new Error("Email atau password tidak valid.");
  try {
    await authPersistenceReady;
    return await signInWithEmailAndPassword(auth, normalizedEmail, password);
  } catch (error: any) {
    const code = String(error?.code || "");
    if (["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"].includes(code)) {
      throw new Error("Username atau password salah.");
    }
    if (code === "auth/too-many-requests") throw new Error("Terlalu banyak percobaan. Silakan coba lagi nanti.");
    throw new Error(code ? `Login gagal (${code}).` : "Login gagal. Silakan coba lagi.");
  }
}

export async function logoutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export async function changeOwnPassword(newPassword: string) {
  if (!auth?.currentUser) throw new Error("Sesi login tidak ditemukan.");
  if (!newPassword || newPassword.length < 4) throw new Error("Password minimal 4 karakter.");
  try {
    await updatePassword(auth.currentUser, newPassword);
  } catch (error: any) {
    const code = String(error?.code || "");
    if (code === "auth/requires-recent-login") {
      throw new Error("Sesi login sudah lama. Silakan logout lalu login kembali, kemudian coba ubah password lagi.");
    }
    throw new Error(code ? `Gagal mengubah password (${code}).` : "Gagal mengubah password.");
  }
}

export function getFirebaseSessionState(): "configured" | "not_configured" {
  return auth ? "configured" : "not_configured";
}
