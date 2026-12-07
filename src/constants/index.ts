import type { DisposisiStatus, UserRole } from "@/types";

export const APP_NAME = "DAPuK";
export const APP_FULL_NAME = "Dashboard Pantau Kinerja";
export const APP_ORG = "Pemerintah Kabupaten Ponorogo";
export const APP_UNIT = "Kecamatan Sampung";
export const APP_ADDRESS = "Jalan Raya Sampung Nomor 01, Kecamatan Sampung, Kabupaten Ponorogo 63454";
export const SOP_NUMBER = "065 / 01 / SOP-DAPUK / 405.30.08 / 2026";
export const SOP_EFFECTIVE_DATE = "November 2026";
export const SOP_LEGAL_BASIS = [
  "UU No. 20 Tahun 2023 tentang Aparatur Sipil Negara",
  "PP No. 30 Tahun 2019 tentang Penilaian Kinerja PNS",
  "Permenpan RB No. 35 Tahun 2012 tentang Pedoman Penyusunan SOP Administrasi Pemerintahan",
  "Permenpan RB No. 6 Tahun 2022 tentang Pengelolaan Kinerja Pegawai ASN",
  "Perbup Ponorogo tentang Kedudukan, Susunan Organisasi, Uraian Tugas dan Fungsi Kecamatan",
] as const;
export const APP_TAGLINE = "Pengendalian Kinerja & Monitoring Tindak Lanjut Disposisi";

export const ROLE_LABELS: Record<UserRole, string> = {
  PIMPINAN: "Pimpinan (Camat)",
  ADMIN: "Admin (Sekretariat)",
  PIC: "PIC / Pelaksana",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  PIMPINAN: "Camat Sampung – memberi disposisi & memantau kinerja",
  ADMIN: "Sekretaris Kecamatan & Tim Admin – verifikasi & kelola tindak lanjut",
  PIC: "Staf / Pelaksana Tugas – menindaklanjuti disposisi",
};

export const STATUS_LABELS: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "Belum Dibaca",
  DIBACA: "Dibaca",
  PROSES: "Proses Tindak Lanjut",
  SELESAI_TEPAT: "Selesai (Tepat Waktu)",
  SELESAI_TERLAMBAT: "Selesai (Melebihi Waktu)",
  BELUM_SELESAI: "Belum Selesai",
};

export const STATUS_SHORT_LABELS: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "Belum Dibaca",
  DIBACA: "Dibaca",
  PROSES: "Proses Tindak Lanjut",
  SELESAI_TEPAT: "Selesai",
  SELESAI_TERLAMBAT: "Selesai (Terlambat)",
  BELUM_SELESAI: "Belum Selesai",
};

export type BadgeTone = "red" | "blue" | "yellow" | "green" | "orange" | "gray";

export const STATUS_TONE: Record<DisposisiStatus, BadgeTone> = {
  BELUM_DIBACA: "red",
  DIBACA: "blue",
  PROSES: "yellow",
  SELESAI_TEPAT: "green",
  SELESAI_TERLAMBAT: "orange",
  BELUM_SELESAI: "red",
};

export const STATUS_BADGE_CLASSES: Record<DisposisiStatus, string> = {
  BELUM_DIBACA: "bg-red-100 text-red-800 border-red-200 ring-red-500/20",
  DIBACA: "bg-blue-100 text-blue-800 border-blue-200 ring-blue-500/20",
  PROSES: "bg-amber-100 text-amber-800 border-amber-200 ring-amber-500/20",
  SELESAI_TEPAT: "bg-emerald-100 text-emerald-800 border-emerald-200 ring-emerald-500/20",
  SELESAI_TERLAMBAT: "bg-orange-100 text-orange-800 border-orange-200 ring-orange-500/20",
  BELUM_SELESAI: "bg-red-100 text-red-800 border-red-200 ring-red-500/20",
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
  Biasa: "bg-slate-100 text-slate-700 border-slate-200",
  Penting: "bg-blue-100 text-blue-700 border-blue-200",
  "Sangat Penting": "bg-orange-100 text-orange-700 border-orange-200",
  Segera: "bg-red-100 text-red-700 border-red-200",
};

export function isOverdue(tenggatWaktu: string, status: DisposisiStatus): boolean {
  if (status === "SELESAI_TEPAT" || status === "SELESAI_TERLAMBAT" || status === "BELUM_SELESAI") return false;
  return new Date(tenggatWaktu).getTime() < Date.now();
}

export function isDoneStatus(status: DisposisiStatus): boolean {
  return status === "SELESAI_TEPAT" || status === "SELESAI_TERLAMBAT";
}

export function isPendingStatus(status: DisposisiStatus): boolean {
  return status === "BELUM_DIBACA" || status === "DIBACA" || status === "PROSES" || status === "BELUM_SELESAI";
}
