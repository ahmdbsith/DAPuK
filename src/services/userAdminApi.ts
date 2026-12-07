import { auth } from "@/lib/firebase/auth";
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
    throw new Error(msg);
  }
  return body;
}

export type ManagedUserInput = { username: string; email?: string; password?: string; displayName: string; nama: string; nip: string; jabatan: string; unitKerja: string; role: UserRole; isActive: boolean };
export const createManagedUser = (input: ManagedUserInput) => request("/api/users", { method: "POST", body: JSON.stringify(input) });
export const updateManagedUser = (uid: string, input: Partial<ManagedUserInput>) => request(`/api/users/${encodeURIComponent(uid)}`, { method: "PATCH", body: JSON.stringify(input) });
export const deleteManagedUser = (uid: string) => request(`/api/users/${encodeURIComponent(uid)}`, { method: "DELETE" });
export const setManagedUserActive = (uid: string, isActive: boolean) => updateManagedUser(uid, { isActive });
