/**
 * Smoke check data Firestore DAPuK (integritas dasar).
 * Tidak mengubah data. Membutuhkan FIREBASE_SERVICE_ACCOUNT / --service-account.
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/smoke-data.mts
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
function readServiceAccount(args: Record<string, string | boolean>, env: Record<string, string>) {
  const p = args["service-account"];
  if (typeof p === "string" && p) return JSON.parse(fs.readFileSync(path.resolve(p), "utf8"));
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT tidak ditemukan. Isi .env atau pakai --service-account.");
  try { return JSON.parse(raw); } catch { return JSON.parse(Buffer.from(raw, "base64").toString("utf8")); }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };
  const sa = readServiceAccount(args, env);
  const app: App = getApps()[0] ?? initializeApp({ credential: cert(sa), projectId: sa.project_id });
  const db = getFirestore(app);

  const [usersSnap, disposisiSnap, notifSnap, actSnap] = await Promise.all([
    db.collection("dapuk_users").get(),
    db.collection("dapuk_disposisi").get(),
    db.collection("dapuk_notifications").get(),
    db.collection("dapuk_activities").get(),
  ]);

  const users = usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
  const disposisi = disposisiSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
  const userIds = new Set(users.map((u) => u.id));

  let warn = 0;
  let okCount = 0;
  const warnLog = (msg: string) => { warn++; console.log("[WARN] " + msg); };
  const ok = (msg: string) => { okCount++; console.log("[OK] " + msg); };

  console.log("=== Smoke Data DAPuK ===");
  console.log(`Users: ${users.length}, Disposisi: ${disposisi.length}, Notifikasi: ${notifSnap.size}, Aktivitas: ${actSnap.size}`);

  const roles = { PIMPINAN: 0, ADMIN: 0, PIC: 0, OTHER: 0 } as Record<string, number>;
  for (const u of users) { roles[u.role] = (roles[u.role] || 0) + 1; }
  console.log("Role:", roles);
  if (roles.PIMPINAN > 0) ok("Ada akun PIMPINAN"); else warnLog("Tidak ada akun PIMPINAN");
  if (roles.ADMIN > 0) ok("Ada akun ADMIN"); else warnLog("Tidak ada akun ADMIN");
  if (roles.PIC > 0) ok("Ada akun PIC"); else warnLog("Tidak ada akun PIC");

  for (const d of disposisi) {
    if (!d.nomorAgenda) warnLog(`Disposisi ${d.id} tanpa nomorAgenda`);
    if (!d.perihal) warnLog(`Disposisi ${d.id} tanpa perihal`);
    if (d.picId && !userIds.has(d.picId)) warnLog(`Disposisi ${d.id} picId tidak ditemukan di dapuk_users (${d.picId})`);
    if (!d.tenggatWaktu) warnLog(`Disposisi ${d.id} tanpa tenggatWaktu`);
  }
  if (disposisi.length > 0) ok("Cek referensi picId disposisi selesai");

  // notifications reference
  let badNotif = 0;
  for (const doc of notifSnap.docs) {
    const n = doc.data() as any;
    if (n.userId && !userIds.has(n.userId)) badNotif++;
  }
  if (badNotif) warnLog(`${badNotif} notifikasi menunjuk userId yang tidak ada`);
  else ok("Referensi userId notifikasi valid");

  console.log(`\nRingkasan: ${okCount} OK, ${warn} warning`);
  process.exit(warn > 0 ? 2 : 0);
}

main().catch((e) => {
  console.error("Gagal smoke data:", e instanceof Error ? e.message : e);
  process.exit(1);
});
