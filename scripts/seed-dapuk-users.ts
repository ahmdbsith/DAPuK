/**
 * Seed DAPuK users to Firestore (Firebase Admin).
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *   node scripts/seed-dapuk-users.ts
 *
 * Optional:
 *   DAPUK_PROJECT_ID=your-project-id
 */
import admin from "firebase-admin";

const projectId = process.env.DAPUK_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId,
  });
}

const db = admin.firestore();

const users = [
  { id: "u-camat", nama: "BAMBANG PRIYONO, S.Sos., M.M.", nip: "197306151998031005", jabatan: "Camat Sampung", unitKerja: "Kecamatan Sampung", role: "PIMPINAN", username: "camat", email: "camat@sampung.ponorogo.go.id", isActive: true },
  { id: "u-sekcam", nama: "SITI RAHAYU, S.Sos., M.M.", nip: "198103102006042012", jabatan: "Sekretaris Kecamatan", unitKerja: "Kecamatan Sampung", role: "ADMIN", username: "sekcam", email: "sekcam@sampung.ponorogo.go.id", isActive: true },
  { id: "u-pic-1", nama: "AGUS SETIAWAN, S.AP.", nip: "198705202010011002", jabatan: "Kasi Pemerintahan", unitKerja: "Seksi Pemerintahan", role: "PIC", username: "agus", email: "agus@sampung.ponorogo.go.id", isActive: true },
  { id: "u-pic-2", nama: "RINA WULANDARI, S.STP.", nip: "199001152014022003", jabatan: "Kasi Pelayanan Umum", unitKerja: "Seksi Pelayanan Umum", role: "PIC", username: "rina", email: "rina@sampung.ponorogo.go.id", isActive: true },
  { id: "u-pic-3", nama: "DEDI KURNIAWAN, S.Sos.", nip: "198912032012011001", jabatan: "Kasi Kesejahteraan Sosial", unitKerja: "Seksi Kesejahteraan Sosial", role: "PIC", username: "dedi", email: "dedi@sampung.ponorogo.go.id", isActive: true },
  { id: "u-pic-4", nama: "EKA NURHAYATI, S.E.", nip: "199205102018012002", jabatan: "Kasubag Umum dan Kepegawaian", unitKerja: "Sub Bagian Umum dan Kepegawaian", role: "PIC", username: "eka", email: "eka@sampung.ponorogo.go.id", isActive: true },
  { id: "u-pic-5", nama: "FAJAR HIDAYAT, A.Md.", nip: "199507222020011001", jabatan: "Staf Pelayanan", unitKerja: "Seksi Pelayanan Umum", role: "PIC", username: "fajar", email: "fajar@sampung.ponorogo.go.id", isActive: true },
];

const now = admin.firestore.FieldValue.serverTimestamp();

for (const u of users) {
  await db.collection("dapuk_users").doc(u.id).set({
    ...u,
    displayName: u.nama,
    uid: u.id,
    createdAt: now,
    updatedAt: now,
  }, { merge: true });
  console.log("Seeded:", u.id, u.role, u.nama);
}

console.log("Done. Seeded", users.length, "DAPuK users.");
