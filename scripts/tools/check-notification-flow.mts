/**
 * Cek statis alur notifikasi DAPuK (in-app + push).
 * Memastikan wiring penting ada: service notification memanggil push API,
 * SW punya handler push, Settings punya kontrol push, API endpoint ada.
 */
import fs from "node:fs";

function read(p: string) { return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; }
function ok(cond: boolean, label: string) { console.log(`${cond ? "[OK]" : "[!!]"} ${label}`); return cond; }

console.log("=== Cek Alur Notifikasi DAPuK ===");
let pass = 0; let fail = 0;
const check = (cond: boolean, label: string) => { if (ok(cond, label)) pass++; else fail++; };

const notif = read("src/services/notifications.ts");
check(notif.includes("createNotification"), "services/notifications.ts punya createNotification");
check(notif.includes("sendPushToUser") || notif.includes("sendPush") || notif.includes("/api/notifications"), "createNotification memicu push (sendPushToUser/API)");
check(notif.includes("dapuk_notifications"), "notifikasi in-app ke koleksi dapuk_notifications");

const pushLib = read("src/lib/push.ts");
check(pushLib.includes("activatePush") || pushLib.includes("subscribePush"), "lib/push.ts punya activate/subscribe push");
check(pushLib.includes("deactivatePush") || pushLib.includes("unsubscribePush"), "lib/push.ts punya deactivate/unsubscribe push");
check(pushLib.includes("testPush"), "lib/push.ts punya testPush");
check(pushLib.includes("getPushPermissionState"), "lib/push.ts punya getPushPermissionState");

const sw = read("public/sw.js");
check(sw.includes("addEventListener(\"push\"") || sw.includes("addEventListener('push'"), "SW handle event push");
check(sw.includes("showNotification"), "SW menampilkan showNotification");
check(sw.includes("notificationclick"), "SW handle notificationclick");
check(sw.includes("pushsubscriptionchange"), "SW handle pushsubscriptionchange");

const settings = read("src/pages/SettingsPage.tsx");
check(settings.includes("activatePush") || settings.includes("subscribePush") || settings.includes("Aktifkan"), "Settings ada kontrol aktifkan push");
check(settings.includes("testPush") || settings.includes("Tes"), "Settings ada kontrol tes push");
check(settings.includes("deactivatePush") || settings.includes("unsubscribePush") || settings.includes("Nonaktifkan"), "Settings ada kontrol nonaktifkan push");

const api = read("api/notifications.ts");
check(api.includes("pushNotificationsHandler") || api.includes("handler") || api.includes("export"), "api/notifications.ts entrypoint push ada");
const server = read("server/pushNotifications.ts");
check(server.includes("webpush") || server.includes("web-push"), "server push memakai web-push");
check(server.includes("sendEachForMulticast") || server.includes("sendNotification"), "server push mengirim notifikasi");
check(server.includes("pushSubscriptions"), "server push menyimpan subscription ke pushSubscriptions");

const context = read("src/context/DapukContext.tsx");
check(context.includes("createNotification"), "DapukContext membuat notifikasi in-app untuk event disposisi");

console.log(`\nRingkasan: ${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);
