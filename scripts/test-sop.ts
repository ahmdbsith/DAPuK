/**
 * Smoke tests for SOP business rules.
 * Run: node --experimental-strip-types scripts/test-sop.ts
 */
import assert from "node:assert/strict";
import { applyAutoStatus, computeStats } from "../src/lib/utils/disposisi.ts";
import type { DisposisiStatus } from "../src/types/index.ts";

function run() {
  const now = Date.parse("2026-12-08T10:00:00.000Z");
  const past = "2026-12-07T10:00:00.000Z";
  const future = "2026-12-09T10:00:00.000Z";

  const unverified = { status: "PROSES" as DisposisiStatus, tenggatWaktu: past, updatedAt: "" };
  assert.equal(applyAutoStatus(unverified, now), unverified);
  assert.equal(
    applyAutoStatus({ ...unverified, diverifikasiAdminId: "admin-1" }, now).status,
    "BELUM_SELESAI",
  );
  assert.equal(
    applyAutoStatus({ ...unverified, diverifikasiAdminId: "admin-1", tenggatWaktu: future }, now).status,
    "PROSES",
  );
  assert.equal(
    applyAutoStatus({ ...unverified, diverifikasiAdminId: "admin-1", tenggatWaktu: "" }, now).status,
    "PROSES",
  );
  assert.equal(
    applyAutoStatus({ ...unverified, status: "SELESAI_TEPAT", diverifikasiAdminId: "admin-1" }, now).status,
    "SELESAI_TEPAT",
  );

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
