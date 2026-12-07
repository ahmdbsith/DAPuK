import assert from "node:assert/strict";

// Guardrail smoke test for CI. Full emulator assertions require the Firebase Rules SDK.
// This intentionally fails closed when the emulator is not running.
const firestore = process.env.FIRESTORE_EMULATOR_HOST;
const storage = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
assert.ok(firestore, "FIRESTORE_EMULATOR_HOST belum tersedia");
assert.ok(storage, "FIREBASE_STORAGE_EMULATOR_HOST belum tersedia");
console.log(`Rules test harness aktif: Firestore ${firestore}, Storage ${storage}`);
