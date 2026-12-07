import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { UserProfile, UserRole } from "@/types";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { listenAuth, loginFirebase, logoutFirebase } from "@/lib/firebase/auth";
import { getDocById } from "@/lib/firebase/firestore";

const LS_KEY_LOGIN_GUARD = "dapuk_login_guard_v1";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

type LoginGuard = { attempts: number; lockedUntil: number };
function readLoginGuard(): LoginGuard {
  try { return JSON.parse(localStorage.getItem(LS_KEY_LOGIN_GUARD) || '{"attempts":0,"lockedUntil":0}'); } catch { return { attempts: 0, lockedUntil: 0 }; }
}
function writeLoginGuard(value: LoginGuard) { try { localStorage.setItem(LS_KEY_LOGIN_GUARD, JSON.stringify(value)); } catch { /* storage unavailable */ } }
function assertLoginAllowed() {
  const guard = readLoginGuard();
  if (guard.lockedUntil > Date.now()) {
    const mins = Math.ceil((guard.lockedUntil - Date.now()) / 60000);
    throw new Error(`Terlalu banyak percobaan gagal. Coba lagi dalam ${mins} menit.`);
  }
}
function registerLoginFailure() {
  const guard = readLoginGuard();
  const attempts = guard.attempts + 1;
  writeLoginGuard({ attempts, lockedUntil: attempts >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0 });
}
function clearLoginFailures() { writeLoginGuard({ attempts: 0, lockedUntil: 0 }); }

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
