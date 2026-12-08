import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { UserProfile, UserRole } from "@/types";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { listenAuth, loginFirebase, logoutFirebase } from "@/lib/firebase/auth";
import { getDocById } from "@/lib/firebase/firestore";

const LS_KEY_LOGIN_GUARD = "dapuk_login_guard_v2";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SCHEDULE_MS = [
  1 * 60 * 1000,   // 5x salah -> tunggu 1 menit
  5 * 60 * 1000,   // salah lagi -> 5 menit
  15 * 60 * 1000,  // 15 menit
  30 * 60 * 1000,  // 30 menit
  60 * 60 * 1000,  // 60 menit (maks)
];

type LoginGuard = { attempts: number; lockedUntil: number; stage: number };
function readLoginGuard(): LoginGuard {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY_LOGIN_GUARD) || "{}");
    return {
      attempts: Number(raw.attempts) || 0,
      lockedUntil: Number(raw.lockedUntil) || 0,
      stage: Number(raw.stage) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0, stage: 0 };
  }
}
function writeLoginGuard(value: LoginGuard) {
  try { localStorage.setItem(LS_KEY_LOGIN_GUARD, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
function formatWait(ms: number) {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins <= 0) return `${secs} detik`;
  if (secs === 0) return `${mins} menit`;
  return `${mins} menit ${secs} detik`;
}
function assertLoginAllowed() {
  const guard = readLoginGuard();
  const remaining = guard.lockedUntil - Date.now();
  if (remaining > 0) {
    throw new Error(`Terlalu banyak percobaan gagal. Coba lagi dalam ${formatWait(remaining)}.`);
  }
}
function registerLoginFailure() {
  const guard = readLoginGuard();
  const attempts = guard.attempts + 1;
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    const duration = LOCKOUT_SCHEDULE_MS[Math.min(guard.stage, LOCKOUT_SCHEDULE_MS.length - 1)];
    writeLoginGuard({ attempts: 0, lockedUntil: Date.now() + duration, stage: guard.stage + 1 });
    return;
  }
  writeLoginGuard({ ...guard, attempts });
}
function clearLoginFailures() { writeLoginGuard({ attempts: 0, lockedUntil: 0, stage: 0 }); }

interface AuthContextValue {
  user: { uid: string; email: string } | null;
  profile: (UserProfile & { email: string; displayName: string; role: UserRole }) | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  loginWithFirebase: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isFirebaseConfigured: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapProfile(uid: string, email: string | null, remote: Partial<UserProfile> | null): UserProfile {
  const username = (remote?.username || (email || "user").split("@")[0]).toLowerCase();
  const avatar = remote?.avatar || (remote as { photoUrl?: string } | null)?.photoUrl;
  return {
    id: uid,
    uid,
    nama: remote?.nama || remote?.displayName || email || "Pengguna",
    displayName: remote?.displayName || remote?.nama || email || "Pengguna",
    nip: remote?.nip || "-",
    jabatan: remote?.jabatan || "-",
    unitKerja: remote?.unitKerja || "Kecamatan Sampung",
    role: (remote?.role as UserRole) || "PIC",
    username,
    email: email || `${username}@dapuk.sampung`,
    avatar,
    isActive: remote?.isActive !== false,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseProfile, setFirebaseProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setIsLoading(false);
      return;
    }
    const unsub = listenAuth(async (fbUser) => {
      if (!fbUser) {
        setFirebaseProfile(null);
        setIsLoading(false);
        return;
      }
      try {
        const remote = await getDocById<UserProfile>("dapuk_users", fbUser.uid);
        if (remote && remote.isActive === false) {
          await logoutFirebase().catch(() => {});
          setFirebaseProfile(null);
          setIsLoading(false);
          return;
        }
        setFirebaseProfile(mapProfile(fbUser.uid, fbUser.email, remote));
      } catch {
        // Jika profil Firestore belum terbaca, gunakan profil minimal dari Firebase Auth.
        setFirebaseProfile(mapProfile(fbUser.uid, fbUser.email, null));
      } finally {
        setIsLoading(false);
      }
    });
    return () => { try { unsub(); } catch { /* noop */ } };
  }, []);

  const profile = firebaseProfile;

  const login = useCallback(async (username: string, password: string) => {
    if (!isFirebaseConfigured) {
      throw new Error("Konfigurasi Firebase belum aktif. Hubungi Admin untuk mengaktifkan sistem produksi.");
    }
    assertLoginAllowed();
    try {
      await loginFirebase(username, password);
      clearLoginFailures();
    } catch (err) {
      registerLoginFailure();
      throw err;
    }
  }, []);

  const loginWithFirebase = useCallback(async (username: string, password: string) => {
    await login(username, password);
  }, [login]);

  const logout = useCallback(async () => {
    await logoutFirebase().catch(() => {});
    setFirebaseProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user: profile ? { uid: profile.id, email: profile.email || `${profile.username}@dapuk.sampung` } : null,
    profile: profile ? { ...profile, email: profile.email || `${profile.username}@dapuk.sampung`, displayName: profile.displayName || profile.nama, role: profile.role } : null,
    isAuthenticated: !!profile && profile.isActive !== false,
    isLoading,
    login,
    loginWithFirebase,
    logout,
    isFirebaseConfigured,
  }), [profile, isLoading, login, loginWithFirebase, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
