/**
 * Cek kesiapan Web Push / FCM (VAPID) untuk DAPuK.
 *
 * Mengecek:
 * - env VAPID + FIREBASE_SERVICE_ACCOUNT
 * - file service worker & manifest
 * - koleksi pushSubscriptions di Firestore (jumlah & contoh field, tanpa menampilkan endpoint penuh)
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-push.mts
 *   node --experimental-strip-types scripts/tools/check-push.mts --service-account ./sa.json
 *   node --experimental-strip-types scripts/tools/check-push.mts --send-test --uid <uid>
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
function mask(value: string | undefined) {
  if (!value) return "(kosong)";
  if (value.length <= 12) return "***";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}
function readServiceAccount(args: Record<string, string | boolean>, env: Record<string, string>) {
  const p = args["service-account"];
  if (typeof p === "string" && p) return JSON.parse(fs.readFileSync(path.resolve(p), "utf8"));
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return JSON.parse(Buffer.from(raw, "base64").toString("utf8")); }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };

  console.log("=== Cek Kesiapan Push/FCM DAPuK ===");
  const checks: Array<[string, boolean, string]> = [];
  checks.push(["VITE_VAPID_PUBLIC_KEY", !!env.VITE_VAPID_PUBLIC_KEY, mask(env.VITE_VAPID_PUBLIC_KEY)]);
  checks.push(["VAPID_PUBLIC_KEY", !!env.VAPID_PUBLIC_KEY, mask(env.VAPID_PUBLIC_KEY)]);
  checks.push(["VAPID_PRIVATE_KEY", !!env.VAPID_PRIVATE_KEY, mask(env.VAPID_PRIVATE_KEY)]);
  checks.push(["VAPID_SUBJECT", !!env.VAPID_SUBJECT, env.VAPID_SUBJECT || "(kosong)"]);
  checks.push(["FIREBASE_SERVICE_ACCOUNT", !!env.FIREBASE_SERVICE_ACCOUNT, env.FIREBASE_SERVICE_ACCOUNT ? "(terisi)" : "(kosong)"]);

  for (const [name, ok, detail] of checks) {
    console.log(`${ok ? "[OK]" : "[!!]"} ${name}: ${detail}`);
  }

  const swPath = path.resolve("public/sw.js");
  const manifestPath = path.resolve("public/manifest.json");
  const sw = fs.existsSync(swPath) ? fs.readFileSync(swPath, "utf8") : "";
  console.log(`\n[${fs.existsSync(swPath) ? "OK" : "!!"}] public/sw.js ${fs.existsSync(swPath) ? "ada" : "tidak ada"}`);
  console.log(`[${fs.existsSync(manifestPath) ? "OK" : "!!"}] public/manifest.json ${fs.existsSync(manifestPath) ? "ada" : "tidak ada"}`);
  console.log(`[${sw.includes("push") ? "OK" : "!!"}] SW memiliki handler push`);
  console.log(`[${sw.includes("notificationclick") ? "OK" : "!!"}] SW memiliki handler notificationclick`);
  console.log(`[${sw.includes("showNotification") ? "OK" : "!!"}] SW memanggil showNotification`);

  const sa = readServiceAccount(args, env);
  if (!sa) {
    console.log("\n[INFO] Service account tidak tersedia, skip cek Firestore pushSubscriptions.");
    process.exit(0);
  }

  const app: App = getApps()[0] ?? initializeApp({ credential: cert(sa), projectId: sa.project_id });
  const db = getFirestore(app);
  const snap = await db.collection("pushSubscriptions").get();
  console.log(`\n=== pushSubscriptions: ${snap.size} dokumen ===`);
  const byUid = new Map<string, number>();
  for (const doc of snap.docs) {
    const data = doc.data() as { uid?: string; endpoint?: string; updatedAt?: unknown };
    const uid = String(data.uid || "(tanpa uid)");
    byUid.set(uid, (byUid.get(uid) || 0) + 1);
  }
  for (const [uid, count] of byUid) {
    console.log(`- uid=${uid}: ${count} subscription`);
  }

  // Optional send test
  if (args["send-test"]) {
    const uid = String(args.uid || "");
    if (!uid) {
      console.error("--send-test membutuhkan --uid <uid>");
      process.exit(1);
    }
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      console.error("VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY wajib untuk --send-test.");
      process.exit(1);
    }
    const webPush = await import("web-push");
    webPush.default.setVapidDetails(env.VAPID_SUBJECT || "mailto:admin@dapuk.local", env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    const targetSnap = await db.collection("pushSubscriptions").where("uid", "==", uid).get();
    console.log(`\nMengirim test push ke ${targetSnap.size} subscription uid=${uid}...`);
    let ok = 0; let fail = 0;
    for (const doc of targetSnap.docs) {
      const sub = doc.data() as { endpoint: string; keys: { p256dh: string; auth: string } };
      try {
        await webPush.default.sendNotification(sub as any, JSON.stringify({ title: "Tes Push DAPuK", body: "Notifikasi tes dari scripts/tools/check-push.mts", url: "/notifikasi" }));
        ok++;
      } catch (e) {
        fail++;
        console.log(`  gagal: ${doc.id}: ${e instanceof Error ? e.message : "unknown"}`);
      }
    }
    console.log(`Hasil test: sukses=${ok}, gagal=${fail}`);
  }

  console.log("\nSelesai.");
  process.exit(0);
}

main().catch((e) => {
  console.error("Gagal cek push:", e instanceof Error ? e.message : e);
  process.exit(1);
});
