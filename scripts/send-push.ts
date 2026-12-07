#!/usr/bin/env node
/**
 * Pengirim notifikasi push (FCM) untuk KADET E-Office.
 *
 * Notifikasi yang dibuat dari aplikasi (disposisi, approval, TTD) tersimpan di
 * Firestore. Untuk benar-benar muncul di perangkat (desktop / status bar HP),
 * push FCM dikirim dari server memakai service account.
 *
 * Contoh:
 *   node scripts/send-push.mjs --all
 *   node scripts/send-push.mjs --email=admin@kadetapp.my.id --title="Uji" --body="Halo"
 *   node scripts/send-push.mjs --inbox          # kirim notifikasi yang belum dikirim
 *
 * Prasyarat: token FCM sudah terdaftar di users/{uid}.fcmTokens
 * (menu Notifikasi Perangkat di aplikasi).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// ─── Baca .env.local / .env ───────────────────────────────────────────────────
function loadEnv() {
  const env = {};
  for (const file of [".env.local", ".env"]) {
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

const env = loadEnv();
if (!env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("FIREBASE_SERVICE_ACCOUNT tidak ditemukan di .env / .env.local");
  process.exit(1);
}

const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);

let admin;
try {
  const mod = await import("firebase-admin");
  // firebase-admin publish CommonJS → pada ESM fungsinya ada di `.default`
  admin = mod.default ?? mod;
} catch {
  console.error(
    "firebase-admin belum terpasang. Jalankan:\n  npm install firebase-admin",
  );
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.project_id,
});

const db = admin.firestore();
const messaging = admin.messaging();

// ─── Argumen CLI ──────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);

const title = args.title || "KADET E-Office";
const body = args.body || "Ada notifikasi baru untuk Anda.";

/**
 * Kirim satu pesan ke daftar token.
 * Token invalid/tidak berlaku dibersihkan otomatis dari Firestore.
 */
async function sendToTokens(tokens, { title: t, body: b, url = "/" }) {
  if (!tokens.length) return { ok: 0, failed: 0, invalid: [] };

  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: { title: t, body: b },
    webpush: {
      fcmOptions: { link: url },
      notification: {
        icon: "/dapuk.webp",
        badge: "/dapuk.webp",
      },
    },
    data: { url },
  });

  const invalid = [];
  res.responses.forEach((r, i) => {
    if (!r.success) {
      const code = r.error?.code ?? "";
      if (
        code.includes("registration-token-not-registered") ||
        code.includes("invalid-argument")
      ) {
        invalid.push(tokens[i]);
      }
      console.error(`  ✖ gagal: ${code} — ${r.error?.message ?? ""}`);
    }
  });

  return { ok: res.successCount, failed: res.failureCount, invalid };
}

// ─── Mode: kirim ke satu pengguna ─────────────────────────────────────────────
async function sendToUser(email) {
  const snap = await db.collection("users").where("email", "==", email).limit(1).get();
  if (snap.empty) {
    console.error(`Pengguna ${email} tidak ditemukan.`);
    return;
  }
  const doc = snap.docs[0];
  const data = doc.data();
  const tokens = data.fcmTokens ?? [];

  if (data.fcmEnabled === false) {
    console.log(`Notifikasi push nonaktif untuk ${email}.`);
    return;
  }
  if (!tokens.length) {
    console.error(
      `Belum ada token perangkat untuk ${email}. Buka aplikasi → Notifikasi Perangkat → Aktifkan.`,
    );
    return;
  }

  console.log(`Mengirim ke ${email} (${tokens.length} perangkat)…`);
  const res = await sendToTokens(tokens, { title, body });

  if (res.invalid.length) {
    await doc.ref.update({
      fcmTokens: tokens.filter((t) => !res.invalid.includes(t)),
    });
    console.log(`  Token tidak berlaku dibersihkan: ${res.invalid.length}`);
  }
  console.log(`✔ Berhasil ${res.ok}, gagal ${res.failed}`);
}

// ─── Mode: kirim ke semua pengguna ─────────────────────────────────────────────
async function sendToAll() {
  const snap = await db.collection("users").get();
  let totalOk = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    const tokens = (data.fcmTokens ?? []).filter((_, i, a) => a.indexOf(_) === i);
    if (data.fcmEnabled === false || !tokens.length) {
      console.log(`– lewati ${data.email} (tidak ada perangkat aktif)`);
      continue;
    }
    console.log(`Mengirim ke ${data.email} (${tokens.length} perangkat)…`);
    const res = await sendToTokens(tokens, { title, body });
    if (res.invalid.length) {
      await doc.ref.update({ fcmTokens: tokens.filter((t) => !res.invalid.includes(t)) });
    }
    totalOk += res.ok;
    console.log(`  ✔ ${res.ok} berhasil, ${res.failed} gagal`);
  }
  console.log(`\nTotal push terkirim: ${totalOk}`);
}

// ─── Mode: kirim antrean notifikasi yang tersimpan di Firestore ────────────────
async function sendInbox() {
  const snap = await db
    .collection("notifikasi")
    .where("pushSent", "==", false)
    .where("createdAt", ">", new Date(Date.now() - 7 * 24 * 3600 * 1000))
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();

  if (snap.empty) {
    console.log("Tidak ada notifikasi baru untuk dikirim.");
    return;
  }

  console.log(`Mengirim ${snap.size} notifikasi…`);
  for (const doc of snap.docs) {
    const n = doc.data();
    const userDoc = await db.collection("users").doc(n.userId).get();
    const tokens = userDoc.exists() ? (userDoc.data().fcmTokens ?? []) : [];
    if (!tokens.length) continue;

    const url =
      n.entityType === "DISPOSISI" || n.entityType === "SURAT_MASUK"
        ? `/surat-masuk/${n.entityId}`
        : `/surat-keluar/${n.entityId}`;

    const res = await sendToTokens(tokens, { title: n.title, body: n.message, url });
    if (res.ok > 0) await doc.ref.update({ pushSent: true, pushSentAt: new Date() });
    if (res.invalid.length && userDoc.exists()) {
      await userDoc.ref.update({
        fcmTokens: tokens.filter((t) => !res.invalid.includes(t)),
      });
    }
  }
  console.log("✔ Antrean selesai.");
}

// ─── Jalankan ─────────────────────────────────────────────────────────────────
try {
  if (args.inbox) await sendInbox();
  else if (args.email) await sendToUser(args.email);
  else if (args.all) await sendToAll();
  else {
    console.log(`Pengirim push KADET E-Office (project: ${serviceAccount.project_id})

  --all                       kirim ke semua perangkat terdaftar
  --email=<email>            kirim ke satu pengguna
  --inbox                     kirim notifikasi Firestore yang belum dipush
  --title="<judul>"           judul notifikasi
  --body="<isi>"             isi notifikasi

Contoh:
  node scripts/send-push.mjs --all --title="Info" --body="Ada disposisi baru"
`);
  }
} catch (err) {
  console.error("Gagal:", err.message);
  process.exit(1);
}

process.exit(0);
