import type { DisposisiStatus, UserRole } from "@/types";

export const APP_NAME = "DAPuK";
export const APP_FULL_NAME = "Dashboard Pantau Kinerja";
export const APP_ORG = "Pemerintah Kabupaten Ponorogo";
export const APP_UNIT = "Kecamatan Sampung";
export const APP_ADDRESS = "Jalan Raya Sampung Nomor 01, Kecamatan Sampung, Kabupaten Ponorogo 63454";
export const SOP_NUMBER = "065 / 01 / SOP-DAPUK / 405.30.08 / 2026";
export const SOP_EFFECTIVE_DATE = "November 2026";

export const ROLE_LABELS: Record<UserRole, string> = {
  PIMPINAN: "Pimpinan",
  ADMIN: "Administrator",
  PIC: "PIC / Pelaksana",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  PIMPINAN: "Membuat disposisi, memilih PIC, dan memantau overview",
  ADMIN: "Memverifikasi disposisi dan mengelola tindak lanjut",
  PIC: "Menindaklanjuti disposisi dan mengisi laporan",
};

export const STATUS_LABELS: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "Belum Dibaca",
  DIBACA: "Dibaca",
  PROSES: "Proses Tindak Lanjut",
  SELESAI_TEPAT: "Selesai (Tepat Waktu)",
  SELESAI_TERLAMBAT: "Selesai (Melebihi Waktu)",
  BELUM_SELESAI: "Belum Selesai",
};

export const STATUS_BADGE_CLASSES: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "bg-red-100 text-red-800 border-red-200 ring-red-500/20 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60",
  DIBACA: "bg-blue-100 text-blue-800 border-blue-200 ring-blue-500/20 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/60",
  PROSES: "bg-amber-100 text-amber-800 border-amber-200 ring-amber-500/20 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60",
  SELESAI_TEPAT: "bg-emerald-100 text-emerald-800 border-emerald-200 ring-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60",
  SELESAI_TERLAMBAT: "bg-orange-100 text-orange-800 border-orange-200 ring-orange-500/20 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/60",
  BELUM_SELESAI: "bg-red-100 text-red-800 border-red-200 ring-red-500/20 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60",
};

export const STATUS_DOT_CLASSES: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "bg-red-500",
  DIBACA: "bg-blue-500",
  PROSES: "bg-amber-500",
  SELESAI_TEPAT: "bg-emerald-500",
  SELESAI_TERLAMBAT: "bg-orange-500",
  BELUM_SELESAI: "bg-red-500",
};

export const SIFAT_OPTIONS = ["Biasa", "Penting", "Sangat Penting", "Segera"] as const;

export const SIFAT_BADGE_CLASSES: Record<string, string> = {
  Biasa: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  Penting: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/60",
  "Sangat Penting": "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/60",
  Segera: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60",
};

export function isOverdue(tenggatWaktu: string, status: DisposisiStatus): boolean {
  if (status === "SELESAI_TEPAT" || status === "SELESAI_TERLAMBAT" || status === "BELUM_SELESAI") return false;
  return new Date(tenggatWaktu).getTime() < Date.now();
}
