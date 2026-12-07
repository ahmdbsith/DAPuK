/**
 * Cek konsistensi route/menu/file halaman DAPuK.
 * Cara pakai:
 *   node --experimental-strip-types scripts/tools/check-routes.mts
 */
import fs from "node:fs";

const router = fs.readFileSync("src/app/router/AppRouter.tsx", "utf8");
const menu = fs.readFileSync("src/constants/menu.ts", "utf8");

const routePaths = [...router.matchAll(/path=\"([^\"]+)\"/g)].map((m) => m[1]);
const menuPaths = [...menu.matchAll(/to:\s*\"([^\"]+)\"/g)].map((m) => m[1]);

const pageFiles = fs.readdirSync("src/pages").filter((f) => f.endsWith(".tsx"));

console.log("=== Route/Menu Check ===");
console.log("Routes:", routePaths.length);
console.log("Menu paths:", menuPaths.length);
console.log("Page files:", pageFiles.length);

const missingMenuRoutes = menuPaths.filter((p) => !routePaths.includes(p));
const missingRouteMenus = routePaths.filter((p) => !p.includes(":") && p !== "*" && p !== "/" && !menuPaths.includes(p) && p !== "/login");

console.log("\nMenu tanpa route:");
missingMenuRoutes.forEach((p) => console.log("- " + p));
if (!missingMenuRoutes.length) console.log("- (aman)");

console.log("\nRoute (non-dinamis) tanpa menu (bisa saja intentional):");
missingRouteMenus.forEach((p) => console.log("- " + p));
if (!missingRouteMenus.length) console.log("- (aman)");

console.log("\nFile halaman:");
pageFiles.sort().forEach((f) => console.log("- " + f));
