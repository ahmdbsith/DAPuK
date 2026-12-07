/**
 * Migrasi data DAPuK dari Firebase project A ke Firebase project B.
 *
 * Yang dimigrasikan (Firestore): dapuk_users, dapuk_disposisi, dapuk_activities, dapuk_notifications, dapuk_surat_keluar, pushSubscriptions
 * Auth users tidak bisa dipindah password-nya lewat Admin SDK biasa; script ini memigrasikan data Firestore.
 * Untuk akun Auth, gunakan provisioning ulang (scripts/seed-dapuk-users.ts) atau export/import sesuai kebijakan.
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/migrate-firebase.mts \
 *     --source ./service-account-source.json \
 *     --target ./service-account-target.json
 *
 * Opsi:
 *   --collections dapuk_users,dapuk_disposisi,...   (default: semua koleksi DAPuK)
 *   --dry-run                                       (hanya hitung, tidak tulis)
 *   --batch 200                                     (ukuran batch tulis)
 */
import fs from "node:fs";
import path from "node:path";
import { initializeApp, cert, getApps, deleteApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

type Args = Record<string, string | boolean>;

function parseArgs(argv: string[]): Args {
  const out: Args = {};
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

function readJson(filePath: string) {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  // Support service account JSON or { serviceAccount: ... }
  return parsed.serviceAccount ?? parsed;
}

async function initApp(name: string, serviceAccountPath: string): Promise<App> {
  const existing = getApps().find((a) => a.name === name);
  if (existing) await deleteApp(existing);
  const sa = readJson(path.resolve(serviceAccountPath));
  return initializeApp({ credential: cert(sa), projectId: sa.project_id }, name);
}

const DEFAULT_COLLECTIONS = [
  "dapuk_users",
  "dapuk_disposisi",
  "dapuk_activities",
  "dapuk_notifications",
  "dapuk_surat_keluar",
  "dapuk_templates",
  "pushSubscriptions",
];

async function migrateCollection(sourceDb: FirebaseFirestore.Firestore, targetDb: FirebaseFirestore.Firestore, collectionName: string, dryRun: boolean, batchSize: number) {
  const snap = await sourceDb.collection(collectionName).get();
  let written = 0;
  let batch = targetDb.batch();
  let batchCount = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    if (!dryRun) {
      batch.set(targetDb.collection(collectionName).doc(doc.id), data, { merge: true });
      batchCount++;
      if (batchCount >= batchSize) {
        await batch.commit();
        written += batchCount;
        batch = targetDb.batch();
        batchCount = 0;
      }
    }
  }
  if (!dryRun && batchCount > 0) {
    await batch.commit();
    written += batchCount;
  }

  return { collection: collectionName, sourceCount: snap.size, written: dryRun ? 0 : written, dryRun };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const source = String(args.source || "");
  const target = String(args.target || "");
  const dryRun = Boolean(args["dry-run"]);
  const batchSize = Math.max(1, Number(args.batch || 200));

  if (!source || !target) {
    console.error("Error: --source dan --target wajib diisi (path service account JSON).");
    process.exit(1);
  }

  const collections = String(args.collections || DEFAULT_COLLECTIONS.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const sourceApp = await initApp("source-app", source);
  const targetApp = await initApp("target-app", target);
  const sourceDb = getFirestore(sourceApp);
  const targetDb = getFirestore(targetApp);

  console.log(`Mode: ${dryRun ? "DRY RUN (tidak menulis)" : "MIGRASI TULIS"}`);
  console.log(`Collections: ${collections.join(", ")}`);

  const results = [];
  for (const col of collections) {
    const result = await migrateCollection(sourceDb, targetDb, col, dryRun, batchSize);
    results.push(result);
    console.log(`- ${result.collection}: source=${result.sourceCount}, written=${result.written}`);
  }

  console.log("\nSelesai.");
  console.table(results);
  process.exit(0);
}

main().catch((err) => {
  console.error("Migrasi gagal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
