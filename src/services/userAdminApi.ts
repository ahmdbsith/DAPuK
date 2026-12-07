import { auth } from "@/lib/firebase/auth";
import type { UserRole } from "@/types";

async function request(path: string, init: RequestInit = {}) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Sesi Firebase tidak tersedia.");
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Operasi manajemen pengguna gagal.");
  return body;
}

export type ManagedUserInput = { username: string; email?: string; password?: string; displayName: string; nama: string; nip: string; jabatan: string; unitKerja: string; role: UserRole; isActive: boolean };
export const createManagedUser = (input: ManagedUserInput) => request("/api/users", { method: "POST", body: JSON.stringify(input) });
export const updateManagedUser = (uid: string, input: Partial<ManagedUserInput>) => request(`/api/users/${encodeURIComponent(uid)}`, { method: "PATCH", body: JSON.stringify(input) });
export const deleteManagedUser = (uid: string) => request(`/api/users/${encodeURIComponent(uid)}`, { method: "DELETE" });
export const setManagedUserActive = (uid: string, isActive: boolean) => updateManagedUser(uid, { isActive });
