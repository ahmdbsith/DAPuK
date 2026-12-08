import type { VercelRequest, VercelResponse } from "@vercel/node";
import { adminAuth, adminDb } from "./firebaseAdmin.js";
import { deleteCloudinaryAsset } from "./cloudinaryAdmin.js";

const roles = new Set(["PIMPINAN", "ADMIN", "PIC"]);

function readableUserLabel(data: Record<string, unknown> | undefined, fallback: string) {
  const name = [data?.displayName, data?.nama, data?.username].find(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  )?.trim() ?? fallback;
  const username = typeof data?.username === "string" ? data.username.trim() : "";
  return username && username !== name ? `${name} (@${username})` : name;
}

async function requireAdmin(req: VercelRequest) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new Error("AUTH_REQUIRED");
  const token = await adminAuth.verifyIdToken(header.slice(7));
  const profile = await adminDb.collection("dapuk_users").doc(token.uid).get();
  const profileData = profile.data();
  if (profileData?.role !== "ADMIN" || profileData?.isActive !== true) throw new Error("FORBIDDEN");
  return {
    uid: token.uid,
    displayName: readableUserLabel(profileData, token.name || token.email || "Administrator"),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const actor = await requireAdmin(req);
    const uid = typeof req.query.uid === "string" ? req.query.uid : undefined;
    if (req.method === "POST" && !uid) {
      const { username, email, password, displayName, role, nama, nip, jabatan, unitKerja } = req.body ?? {};
      const cleanUsername = typeof username === "string" ? username.trim().toLowerCase() : "";
      const explicitEmail = typeof email === "string" && email.includes("@") ? email.trim().toLowerCase() : "";
      // Gunakan email canonical berbasis username agar konsisten dengan login username->email.
      const loginEmail = cleanUsername ? `${cleanUsername}@dapuk.sampung` : explicitEmail;
      if (!/^[a-z0-9._-]{4,64}$/.test(cleanUsername) || typeof password !== "string" || password.length < 6 || !roles.has(role)) return res.status(400).json({ error: "Username minimal 4 karakter, password minimal 6 karakter, dan role wajib valid." });
      const user = await adminAuth.createUser({ email: loginEmail, password, displayName, disabled: false });
      await adminAuth.setCustomUserClaims(user.uid, { role });
      await adminDb.collection("dapuk_users").doc(user.uid).set({ id: user.uid, uid: user.uid, username: cleanUsername, email: loginEmail, displayName, nama, nip, jabatan, unitKerja, role, isActive: true, createdAt: new Date().toISOString(), createdBy: actor.uid }, { merge: true });
      const targetName = readableUserLabel({ displayName, nama, username: cleanUsername }, cleanUsername);
      const timestamp = new Date().toISOString();
      await adminDb.collection("dapuk_activities").add({
        userId: actor.uid,
        userName: actor.displayName,
        userRole: "ADMIN",
        action: "USER_CREATE",
        description: `Membuat akun ${targetName} dengan peran ${role}.`,
        timestamp,
        createdAt: timestamp,
      });
      return res.status(201).json({ uid: user.uid });
    }
    if (!uid) return res.status(400).json({ error: "UID wajib diisi." });
    if (req.method === "PATCH") {
      const { role, isActive, password, ...profile } = req.body ?? {};
      const targetRef = adminDb.collection("dapuk_users").doc(uid);
      const targetSnapshot = await targetRef.get();
      const targetProfile = targetSnapshot.data();
      const targetName = readableUserLabel({ ...targetProfile, ...profile }, "Pengguna");
      if (role && !roles.has(role)) return res.status(400).json({ error: "Role tidak valid." });
      if (typeof password === "string" && password.length > 0 && password.length < 6) {
        return res.status(400).json({ error: "Password minimal 6 karakter." });
      }
      if (uid === actor.uid && isActive === false) {
        return res.status(400).json({ error: "Akun sendiri tidak dapat dinonaktifkan." });
      }

      const nextUsername = typeof profile.username === "string" ? profile.username.trim().toLowerCase() : "";
      if (nextUsername && !/^[a-z0-9._-]{4,64}$/.test(nextUsername)) {
        return res.status(400).json({ error: "Username minimal 4 karakter dan hanya boleh huruf kecil, angka, titik, underscore, atau strip." });
      }

      const explicitEmail = typeof profile.email === "string" && profile.email.includes("@")
        ? profile.email.trim().toLowerCase()
        : "";
      const derivedEmail = nextUsername ? `${nextUsername}@dapuk.sampung` : "";
      // Prioritaskan email berbasis username agar mekanisme login tetap konsisten.
      const nextEmail = derivedEmail || explicitEmail;

      const authUpdate: Record<string, unknown> = {};
      if (typeof isActive === "boolean") authUpdate.disabled = isActive === false;
      if (typeof password === "string" && password.length >= 4) authUpdate.password = password;
      if (typeof profile.displayName === "string" && profile.displayName.trim()) authUpdate.displayName = profile.displayName.trim();
      if (nextEmail) authUpdate.email = nextEmail;
      if (Object.keys(authUpdate).length > 0) {
        await adminAuth.updateUser(uid, authUpdate as any);
      }

      if (role) await adminAuth.setCustomUserClaims(uid, { role });

      const docUpdate: Record<string, unknown> = { ...profile, updatedAt: new Date().toISOString(), updatedBy: actor.uid };
      if (nextUsername) docUpdate.username = nextUsername;
      if (nextEmail) docUpdate.email = nextEmail;
      if (role) docUpdate.role = role;
      if (typeof isActive === "boolean") docUpdate.isActive = isActive;
      // jangan simpan password plaintext ke Firestore
      delete (docUpdate as any).password;

      await targetRef.set(docUpdate, { merge: true });
      const previousAvatar = typeof targetProfile?.avatar === "string" ? targetProfile.avatar : "";
      const nextAvatar = typeof profile.avatar === "string" ? profile.avatar : previousAvatar;
      if (previousAvatar && previousAvatar !== nextAvatar) {
        await deleteCloudinaryAsset(previousAvatar);
      }
      const timestamp = new Date().toISOString();
      await adminDb.collection("dapuk_activities").add({
        userId: actor.uid,
        userName: actor.displayName,
        userRole: "ADMIN",
        action: "USER_UPDATE",
        description: `Memperbarui akun ${targetName}.`,
        timestamp,
        createdAt: timestamp,
      });
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") {
      if (uid === actor.uid) return res.status(400).json({ error: "Akun admin yang sedang digunakan tidak dapat dihapus." });
      const targetSnapshot = await adminDb.collection("dapuk_users").doc(uid).get();
      const targetData = targetSnapshot.data();
      const targetName = readableUserLabel(targetData, "Pengguna");
      const previousAvatar = typeof targetData?.avatar === "string" ? targetData.avatar : "";
      await adminAuth.deleteUser(uid);
      await adminDb.collection("dapuk_users").doc(uid).delete();
      if (previousAvatar) await deleteCloudinaryAsset(previousAvatar);
      const timestamp = new Date().toISOString();
      await adminDb.collection("dapuk_activities").add({
        userId: actor.uid,
        userName: actor.displayName,
        userRole: "ADMIN",
        action: "USER_DELETE",
        description: `Menghapus akun ${targetName}.`,
        timestamp,
        createdAt: timestamp,
      });
      return res.status(204).end();
    }
    return res.status(405).json({ error: "Method tidak didukung." });
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
    if (code === "auth/email-already-exists") {
      return res.status(409).json({ error: "Username/email sudah digunakan akun lain. Gunakan username berbeda." });
    }
    if (code === "auth/invalid-password") {
      return res.status(400).json({ error: "Password tidak valid. Gunakan minimal 6 karakter untuk keamanan akun." });
    }
    if (code === "auth/user-not-found") {
      return res.status(404).json({ error: "Akun Auth pengguna tidak ditemukan. Buat ulang akun dari menu Pengguna." });
    }
    const message = error instanceof Error ? error.message : "INTERNAL_ERROR";
    return res.status(message === "AUTH_REQUIRED" ? 401 : message === "FORBIDDEN" ? 403 : 500).json({ error: message });
  }
}
