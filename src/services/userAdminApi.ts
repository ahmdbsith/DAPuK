import { auth } from "@/lib/firebase/auth";
import { patchDoc } from "@/lib/firebase/firestore";
import type { UserRole } from "@/types";

async function request(path: string, init: RequestInit = {}) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Sesi Firebase tidak tersedia.");
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  const text = await response.text().catch(() => "");
  let body: any = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = {}; }
  if (!response.ok) {
    const msg = body?.error || (response.status === 404 ? "API manajemen pengguna tidak tersedia. Pastikan deploy Vercel/API aktif." : `Operasi manajemen pengguna gagal (${response.status}).`);
    const err: any = new Error(msg);
    err.status = response.status;
    throw err;
  }
  return body;
}

function isApiUnavailable(error: unknown) {
  const status = (error as any)?.status;
  return status === 404 || status === 405;
}

export type ManagedUserInput = { username: string; email?: string; password?: string; displayName: string; nama: string; nip: string; jabatan: string; unitKerja: string; role: UserRole; isActive: boolean };
export const createManagedUser = (input: ManagedUserInput) => request("/api/users", { method: "POST", body: JSON.stringify(input) });

export const updateManagedUser = async (uid: string, input: Partial<ManagedUserInput>) => {
  try {
    return await request(`/api/users/${encodeURIComponent(uid)}`, { method: "PATCH", body: JSON.stringify(input) });
  } catch (error) {
    // Fallback: jika API Vercel tidak aktif (local vite dev), update profil Firestore langsung.
    // Catatan: perubahan password/Auth Admin tetap butuh API server.
    if (!isApiUnavailable(error)) throw error;
    const { password, ...rest } = input as any;
    const payload: Record<string, unknown> = { ...rest, updatedAt: new Date().toISOString() };
    delete (payload as any).password;
    await patchDoc("dapuk_users", uid, payload);
    if (typeof password === "string" && password.length >= 4) {
      throw new Error("Data profil tersimpan, tetapi perubahan password membutuhkan API server (/api/users) yang aktif.");
    }
    return { ok: true, fallback: "firestore" };
  }
};

export const deleteManagedUser = async (uid: string) => {
  try {
    return await request(`/api/users/${encodeURIComponent(uid)}`, { method: "DELETE" });
  } catch (error) {
    if (!isApiUnavailable(error)) throw error;
    throw new Error("Hapus akun membutuhkan API server (/api/users) yang aktif di Vercel. Di mode lokal tanpa API, gunakan nonaktifkan akun.");
  }
};

export const setManagedUserActive = (uid: string, isActive: boolean) => updateManagedUser(uid, { isActive });
