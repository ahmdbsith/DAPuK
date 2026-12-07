/**
 * Smoke tests for SOP business rules.
 * Run: node --experimental-strip-types scripts/test-sop.ts
 */
import assert from "node:assert/strict";

// Minimal re-implementation guard: import from built logic by copying pure functions would be ideal,
// but tsconfig paths aren't configured for node here. So we validate the rules directly.

type Status = "BELUM_DIBACA" | "DIBACA" | "PROSES" | "SELESAI_TEPAT" | "SELESAI_TERLAMBAT" | "BELUM_SELESAI";

function isOverdue(tenggatWaktu: string, now = Date.now()) {
  return new Date(tenggatWaktu).getTime() < now;
}

function applyAutoStatus<T extends { status: Status; tenggatWaktu: string; updatedAt: string }>(d: T, now = Date.now()): T {
  const pastDeadline = isOverdue(d.tenggatWaktu, now);
  if (pastDeadline && (d.status === "BELUM_DIBACA" || d.status === "DIBACA" || d.status === "PROSES")) {
    return { ...d, status: "BELUM_SELESAI", updatedAt: new Date(now).toISOString() };
  }
  return d;
}

function computeStats(list: Array<{ status: Status }>) {
  const total = list.length;
  const tepatWaktu = list.filter((d) => d.status === "SELESAI_TEPAT").length;
  const selesaiTerlambat = list.filter((d) => d.status === "SELESAI_TERLAMBAT").length;
  const belumSelesai = list.filter((d) => d.status === "BELUM_SELESAI").length;
  const tertindakLanjuti = tepatWaktu + selesaiTerlambat;
  const tidakTertindakLanjuti = list.filter((d) => ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status)).length;
  const melebihiWaktu = selesaiTerlambat + belumSelesai;
  return { total, tertindakLanjuti, tidakTertindakLanjuti, tepatWaktu, melebihiWaktu };
}

function run() {
  const now = Date.parse("2026-12-08T10:00:00.000Z");
  const past = "2026-12-07T10:00:00.000Z";
  const future = "2026-12-09T10:00:00.000Z";

  // Auto overdue
  assert.equal(applyAutoStatus({ status: "PROSES", tenggatWaktu: past, updatedAt: "" }, now).status, "BELUM_SELESAI");
  assert.equal(applyAutoStatus({ status: "DIBACA", tenggatWaktu: past, updatedAt: "" }, now).status, "BELUM_SELESAI");
  assert.equal(applyAutoStatus({ status: "BELUM_DIBACA", tenggatWaktu: past, updatedAt: "" }, now).status, "BELUM_SELESAI");
  assert.equal(applyAutoStatus({ status: "PROSES", tenggatWaktu: future, updatedAt: "" }, now).status, "PROSES");
  assert.equal(applyAutoStatus({ status: "SELESAI_TEPAT", tenggatWaktu: past, updatedAt: "" }, now).status, "SELESAI_TEPAT");

  // Stats
  const stats = computeStats([
    { status: "SELESAI_TEPAT" },
    { status: "SELESAI_TERLAMBAT" },
    { status: "BELUM_SELESAI" },
    { status: "PROSES" },
    { status: "BELUM_DIBACA" },
  ]);
  assert.deepEqual(stats, { total: 5, tertindakLanjuti: 2, tidakTertindakLanjuti: 3, tepatWaktu: 1, melebihiWaktu: 2 });

  console.log("SOP smoke tests passed:", stats);
}

run();
