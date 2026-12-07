/**
 * Cek konfigurasi Firebase DAPuK dan ringkasan data Firestore.
 *
 * Pakai .env/.env.local (FIREBASE_SERVICE_ACCOUNT) atau --service-account.
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-firebase.mts
 *   node --experimental-strip-types scripts/tools/check-firebase.mts --service-account ./sa.json
 */
import fs from "node:fs";
import path from "node:path";
import { initializeApp, cert, getApps, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function parseArgs(argv: string[]) {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

function loadEnv(file: string) {
  const o: Record<string, string> = {};
  if (!fs.existsSync(file)) return o;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    o[m[1]] = v;
  }
  return o;
}

function readServiceAccount(args: Record<string, string | boolean>) {
  const p = args["service-account"];
  if (typeof p === "string" && p) return JSON.parse(fs.readFileSync(path.resolve(p), "utf8"));
  const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT tidak ditemukan. Isi .env atau pakai --service-account.");
  try { return JSON.parse(raw); } catch { return JSON.parse(Buffer.from(raw, "base64").toString("utf8")); }
}

function mask(value: string | undefined) {
  if (!value) return "(kosong)";
  if (value.length <= 10) return "***";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };
  const sa = readServiceAccount(args);

  console.log("=== Cek Konfigurasi Firebase DAPuK ===");
  console.log("project_id:", sa.project_id || "(tidak ada)");
  console.log("client_email:", sa.client_email || "(tidak ada)");
  console.log("VITE_FIREBASE_PROJECT_ID:", env.VITE_FIREBASE_PROJECT_ID || "(kosong)");
  console.log("VITE_FIREBASE_API_KEY:", mask(env.VITE_FIREBASE_API_KEY));
  console.log("VITE_VAPID_PUBLIC_KEY:", mask(env.VITE_VAPID_PUBLIC_KEY));
  console.log("VAPID_PRIVATE_KEY:", mask(env.VAPID_PRIVATE_KEY));
  console.log("CLOUDINARY_CLOUD_NAME:", env.VITE_CLOUDINARY_CLOUD_NAME || env.CLOUDINARY_CLOUD_NAME || "(kosong)");

  const app: App = getApps()[0] ?? initializeApp({ credential: cert(sa), projectId: sa.project_id });
  const db = getFirestore(app);

  const collections = ["dapuk_users", "dapuk_disposisi", "dapuk_activities", "dapuk_notifications", "dapuk_surat_keluar", "dapuk_templates", "pushSubscriptions"];
  console.log("\n=== Ringkasan Koleksi Firestore ===");
  for (const name of collections) {
    try {
      const snap = await db.collection(name).get();
      console.log(`${name}: ${snap.size} dokumen`);
    } catch (err) {
      console.log(`${name}: ERROR (${err instanceof Error ? err.message : "unknown"})`);
    }
  }

  // Check active/inactive users
  try {
    const users = await db.collection("dapuk_users").get();
    const active = users.docs.filter((d) => d.data().isActive !== false).length;
    const inactive = users.size - active;
    console.log(`\nUser aktif: ${active}, nonaktif: ${inactive}`);
  } catch {}

  console.log("\nSelesai.");
  process.exit(0);
}

main().catch((e) => {
  console.error("Gagal cek Firebase:", e instanceof Error ? e.message : e);
  process.exit(1);
});
