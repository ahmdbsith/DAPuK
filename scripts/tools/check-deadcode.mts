/**
 * Heuristic dead-code checker untuk DAPuK.
 * - Mendeteksi file src yang tidak pernah diimport oleh file lain.
 * - Mendeteksi export bernama yang tampaknya tidak dipakai.
 *
 * Ini heuristik (bukan bukti mutlak). Cek manual sebelum hapus.
 *
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-deadcode.mts
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "src");
const exts = [".ts", ".tsx", ".mts", ".js", ".jsx"];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (exts.some((e) => full.endsWith(e))) out.push(full);
  }
  return out;
}

function normalize(p: string) {
  return p.replace(/\\/g, "/");
}

const files = walk(ROOT);
const relFiles = files.map((f) => normalize(path.relative(ROOT, f)));
const contents = new Map<string, string>();
for (const f of files) contents.set(normalize(path.relative(ROOT, f)), fs.readFileSync(f, "utf8"));

// Build import graph (heuristic)
const imported = new Set<string>();

function resolveImport(fromFile: string, spec: string): string | null {
  let target = spec;
  if (spec.startsWith("@/")) target = spec.slice(2);
  else if (spec.startsWith(".")) target = normalize(path.join(path.dirname(fromFile), spec));
  else return null; // package

  const candidates = [
    target,
    ...exts.map((e) => target + e),
    ...exts.map((e) => normalize(path.join(target, "index" + e))),
  ];
  for (const c of candidates) {
    if (contents.has(c)) return c;
  }
  return null;
}

const importRe = /from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

for (const [file, content] of contents) {
  let m: RegExpExecArray | null;
  while ((m = importRe.exec(content))) {
    const spec = m[1] || m[2];
    const resolved = resolveImport(file, spec);
    if (resolved) imported.add(resolved);
  }
}

const entryLike = new Set([
  "main.tsx",
  "app/App.tsx",
  "app/router/AppRouter.tsx",
  "vite-env.d.ts",
]);

const unusedFiles = relFiles.filter((f) => !imported.has(f) && !entryLike.has(f) && !f.endsWith(".d.ts"));

console.log("=== Dead Code Check (Heuristik) ===");
console.log(`Total file src: ${relFiles.length}`);
console.log(`File ter-import: ${imported.size}`);
console.log(`Potensi file tidak terpakai: ${unusedFiles.length}`);
if (unusedFiles.length) {
  console.log("\n[Potensi file tidak terimport]");
  for (const f of unusedFiles.sort()) console.log("- " + f);
} else {
  console.log("Tidak ada file tidak terimport terdeteksi.");
}

// Unused named exports heuristic
const exportRe = /export\s+(?:const|function|class|type|interface|enum)\s+([A-Za-z0-9_]+)/g;
const unusedExports: Array<{ file: string; name: string }> = [];
for (const [file, content] of contents) {
  let m: RegExpExecArray | null;
  while ((m = exportRe.exec(content))) {
    const name = m[1];
    // skip default/common names
    if (["default"].includes(name)) continue;
    let count = 0;
    for (const [other, otherContent] of contents) {
      if (other === file) continue;
      // very rough: word boundary occurrence
      const re = new RegExp(`\\b${name}\\b`, "g");
      const matches = otherContent.match(re);
      if (matches) count += matches.length;
    }
    // also count local references beyond declaration (rough)
    const local = content.match(new RegExp(`\\b${name}\\b`, "g"));
    const localCount = local ? local.length : 0;
    if (count === 0 && localCount <= 1) {
      unusedExports.push({ file, name });
    }
  }
}

console.log(`\nPotensi export tidak terpakai: ${unusedExports.length}`);
for (const e of unusedExports.slice(0, 120)) console.log(`- ${e.file}: ${e.name}`);
if (unusedExports.length > 120) console.log(`... dan ${unusedExports.length - 120} lainnya`);
console.log("\nCatatan: hasil ini heuristik. Jangan hapus tanpa verifikasi manual.");
