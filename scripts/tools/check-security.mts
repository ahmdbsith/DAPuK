/**
 * Cek keamanan dasar repo DAPuK.
 * - Memastikan .env / service account tidak ter-track git
 * - Memindai pola secret hardcode di file source
 * - Mengecek header aturan firebase rules penting
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-security.mts
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "dist" || e.name === ".git") continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function trackedFiles(): string[] {
  try {
    return execSync("git ls-files", { cwd: ROOT, encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
}

const tracked = trackedFiles();
const issues: string[] = [];
const warns: string[] = [];

console.log("=== Cek Keamanan DAPuK ===");
console.log(`File ter-track git: ${tracked.length}`);

const forbiddenTracked = tracked.filter((f) => /(^|\/)\.env($|\.|local)|service-account|firebase-adminsdk|AKUN-.*\.xlsx$/i.test(f) && f !== ".env.example");
if (forbiddenTracked.length) {
  issues.push(`File sensitif ter-track git: ${forbiddenTracked.join(", ")}`);
} else {
  console.log("[OK] Tidak ada .env/service-account/xlsx akun yang ter-track (selain .env.example).");
}

const patterns: Array<{ name: string; re: RegExp }> = [
  { name: "Private key PEM", re: /-----BEGIN (?:RSA )?PRIVATE KEY-----/ },
  { name: "Firebase service account JSON key", re: /"private_key_id"\s*:\s*"[a-f0-9]+"/i },
  { name: "Hardcoded VAPID private key", re: /VAPID_PRIVATE_KEY\s*=\s*["']?[A-Za-z0-9_\-]{20,}/ },
  { name: "Hardcoded Firebase API key assignment", re: /VITE_FIREBASE_API_KEY\s*=\s*["']?AIza[0-9A-Za-z_\-]{20,}/ },
];

const scanExt = new Set([".ts", ".tsx", ".mts", ".js", ".json", ".md", ".rules", ".html"]);
for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  if (rel.startsWith("node_modules/") || rel.startsWith("dist/")) continue;
  if (!scanExt.has(path.extname(file))) continue;
  if (rel === ".env.example") continue;
  // skip this tool itself (contains pattern strings)
  if (rel.endsWith("scripts/tools/check-security.mts")) continue;
  const content = fs.readFileSync(file, "utf8");
  for (const p of patterns) {
    if (p.re.test(content)) {
      // allow .env local files but flag as warning if present on disk
      if (rel.startsWith(".env")) warns.push(`${p.name} ditemukan di ${rel} (pastikan tidak di-commit)`);
      else issues.push(`${p.name} ditemukan di ${rel}`);
    }
  }
}

if (fs.existsSync(".env") && !tracked.includes(".env")) {
  console.log("[OK] .env ada di disk tapi tidak ter-track git.");
}
if (fs.existsSync(".gitignore")) {
  const gi = fs.readFileSync(".gitignore", "utf8");
  for (const must of [".env", "service-account", "*.tsbuildinfo"]) {
    if (gi.includes(must)) console.log(`[OK] .gitignore memuat '${must}'`);
    else warns.push(`.gitignore belum memuat '${must}'`);
  }
} else {
  issues.push(".gitignore tidak ditemukan");
}

const rulesPath = "firestore.rules";
if (fs.existsSync(rulesPath)) {
  const rules = fs.readFileSync(rulesPath, "utf8");
  const requiredSnippets = ["dapuk_users", "dapuk_disposisi", "dapuk_notifications", "pushSubscriptions", "isAdmin()"];
  for (const s of requiredSnippets) {
    if (rules.includes(s)) console.log(`[OK] firestore.rules memuat '${s}'`);
    else warns.push(`firestore.rules tidak memuat '${s}'`);
  }
} else {
  warns.push("firestore.rules tidak ditemukan");
}

console.log("\n=== Hasil ===");
if (warns.length) {
  console.log("Peringatan:");
  for (const w of warns) console.log("- " + w);
}
if (issues.length) {
  console.log("Masalah:");
  for (const i of issues) console.log("- " + i);
  process.exit(1);
}
console.log("Tidak ada masalah keamanan kritis yang terdeteksi (cek dasar).");
