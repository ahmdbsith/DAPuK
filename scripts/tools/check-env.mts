/**
 * Cek kelengkapan environment variable DAPuK (tanpa menampilkan nilai rahasia).
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-env.mts
 */
import fs from "node:fs";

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

const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };

const groups: Array<{ name: string; keys: string[]; optional?: boolean }> = [
  { name: "Firebase Client", keys: ["VITE_FIREBASE_API_KEY", "VITE_FIREBASE_AUTH_DOMAIN", "VITE_FIREBASE_PROJECT_ID", "VITE_FIREBASE_MESSAGING_SENDER_ID", "VITE_FIREBASE_APP_ID"] },
  { name: "Cloudinary", keys: ["VITE_CLOUDINARY_CLOUD_NAME", "VITE_CLOUDINARY_UPLOAD_PRESET"] },
  { name: "Cloudinary Admin (opsional)", keys: ["CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"], optional: true },
  { name: "Push/VAPID", keys: ["VITE_VAPID_PUBLIC_KEY", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"] },
  { name: "Firebase Admin", keys: ["FIREBASE_SERVICE_ACCOUNT"] },
  { name: "Opsional", keys: ["VITE_APP_BASE_URL"], optional: true },
];

let missingRequired = 0;
console.log("=== Cek Env DAPuK ===");
for (const g of groups) {
  console.log(`\n[${g.name}]`);
  for (const k of g.keys) {
    const ok = !!env[k] && String(env[k]).trim() !== "";
    if (!ok && !g.optional) missingRequired++;
    const status = ok ? "OK" : (g.optional ? "KOSONG (opsional)" : "KOSONG");
    console.log(`- ${k}: ${status}`);
  }
}

console.log(`\nRingkasan: ${missingRequired === 0 ? "semua env wajib terisi" : `${missingRequired} env wajib belum terisi`}`);
if (missingRequired > 0) process.exitCode = 1;
