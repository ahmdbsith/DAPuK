import type { VercelRequest, VercelResponse } from "@vercel/node";
import { adminAuth, adminDb } from "./firebaseAdmin.js";

const roles = new Set(["PIMPINAN", "ADMIN", "PIC"]);

async function requireAdmin(req: VercelRequest) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new Error("AUTH_REQUIRED");
  const token = await adminAuth.verifyIdToken(header.slice(7));
  const profile = await adminDb.collection("dapuk_users").doc(token.uid).get();
  if (profile.data()?.role !== "ADMIN" || profile.data()?.isActive !== true) throw new Error("FORBIDDEN");
  return token;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const actor = await requireAdmin(req);
    const uid = typeof req.query.uid === "string" ? req.query.uid : undefined;
    if (req.method === "POST" && !uid) {
      const { username, email, password, displayName, role, nama, nip, jabatan, unitKerja } = req.body ?? {};
      const cleanUsername = typeof username === "string" ? username.trim().toLowerCase() : "";
      const loginEmail = typeof email === "string" && email.includes("@") ? email.trim().toLowerCase() : `${cleanUsername}@dapuk.sampung`;
      if (!/^[a-z0-9._-]{4,64}$/.test(cleanUsername) || typeof password !== "string" || password.length < 4 || !roles.has(role)) return res.status(400).json({ error: "Username minimal 4 karakter, password minimal 4 karakter, dan role wajib valid." });
      const user = await adminAuth.createUser({ email: loginEmail, password, displayName, disabled: false });
      await adminAuth.setCustomUserClaims(user.uid, { role });
      await adminDb.collection("dapuk_users").doc(user.uid).set({ id: user.uid, uid: user.uid, username: cleanUsername, email: loginEmail, displayName, nama, nip, jabatan, unitKerja, role, isActive: true, createdAt: new Date().toISOString(), createdBy: actor.uid }, { merge: true });
      await adminDb.collection("dapuk_activities").add({ userId: actor.uid, userRole: "ADMIN", action: "USER_CREATE", description: `Membuat akun ${email} dengan role ${role}.`, timestamp: new Date().toISOString(), createdAt: new Date().toISOString() });
      return res.status(201).json({ uid: user.uid });
    }
    if (!uid) return res.status(400).json({ error: "UID wajib diisi." });
    if (req.method === "PATCH") {
      const { role, isActive, ...profile } = req.body ?? {};
      if (role && !roles.has(role)) return res.status(400).json({ error: "Role tidak valid." });
      await adminAuth.updateUser(uid, { disabled: isActive === false });
      if (role) await adminAuth.setCustomUserClaims(uid, { role });
      await adminDb.collection("dapuk_users").doc(uid).set({ ...profile, ...(role ? { role } : {}), isActive: isActive !== false, updatedAt: new Date().toISOString(), updatedBy: actor.uid }, { merge: true });
      await adminDb.collection("dapuk_activities").add({ userId: actor.uid, userRole: "ADMIN", action: "USER_UPDATE", description: `Memperbarui akun ${uid}.`, timestamp: new Date().toISOString(), createdAt: new Date().toISOString() });
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") {
      if (uid === actor.uid) return res.status(400).json({ error: "Akun admin yang sedang digunakan tidak dapat dihapus." });
      await adminAuth.deleteUser(uid);
      await adminDb.collection("dapuk_users").doc(uid).delete();
      await adminDb.collection("dapuk_activities").add({ userId: actor.uid, userRole: "ADMIN", action: "USER_DELETE", description: `Menghapus akun ${uid}.`, timestamp: new Date().toISOString(), createdAt: new Date().toISOString() });
      return res.status(204).end();
    }
    return res.status(405).json({ error: "Method tidak didukung." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "INTERNAL_ERROR";
    return res.status(message === "AUTH_REQUIRED" ? 401 : message === "FORBIDDEN" ? 403 : 500).json({ error: message });
  }
}
