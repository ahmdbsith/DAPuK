/**
 * DAPuK - Dashboard Pantau Kinerja
 * Domain types for Kecamatan Sampung, Kabupaten Ponorogo
 */

export type UserRole = "PIMPINAN" | "ADMIN" | "PIC";

export type DisposisiStatus =
  | "BELUM_DIBACA"
  | "DIBACA"
  | "PROSES"
  | "SELESAI_TEPAT"
  | "SELESAI_TERLAMBAT"
  | "BELUM_SELESAI";

export interface UserProfile {
  id: string;
  uid: string;
  nama: string;
  displayName: string;
  nip: string;
  jabatan: string;
  unitKerja: string;
  role: UserRole;
  username: string;
  /** Deprecated compatibility field; passwords must never be persisted in production. */
  password?: string;
  email?: string;
  avatar?: string;
  isActive: boolean;
}

export interface Lampiran {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl?: string; // base64 fallback bila storage tidak tersedia
  uploadedAt: string;
}

export interface Disposisi {
  id: string;
  nomorAgenda: string;
  nomorSurat: string;
  tanggalSurat: string;
  tanggalDisposisi: string;
  asalSurat: string;
  perihal: string;
  isiDisposisi: string;
  arahanTeknis: string;
  sifat: "Biasa" | "Penting" | "Sangat Penting" | "Segera";
  // Actors
  dibuatOlehId: string;
  dibuatOlehNama: string;
  dibuatOlehRole: UserRole;
  diverifikasiAdminId?: string;
  diverifikasiAdminNama?: string;
  picId: string;
  picNama: string;
  picJabatan: string;
  // Timing
  tenggatWaktu: string; // ISO datetime; empty while awaiting assignment parameters
  // Status & progress
  status: DisposisiStatus;
  progress: number; // 0-100
  kendala: string;
  catatanAdmin: string;
  catatanPimpinan?: string;
  laporanDiverifikasiAt?: string;
  laporanDiverifikasiOleh?: string;
  perluRevisi?: boolean;
  // Evidence
  suratDasar?: Lampiran;
  buktiPelaporan?: Lampiran;
  // Tracking timestamps
  dibacaAt?: string;
  diprosesAt?: string;
  selesaiAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  disposisiId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  description: string;
  timestamp: string;
}

export interface DashboardStats {
  total: number;
  tertindakLanjuti: number; // SELESAI_TEPAT + SELESAI_TERLAMBAT
  tidakTertindakLanjuti: number; // BELUM_DIBACA, DIBACA, PROSES, BELUM_SELESAI
  tepatWaktu: number; // SELESAI_TEPAT
  melebihiWaktu: number; // SELESAI_TERLAMBAT + BELUM_SELESAI
}

export interface Notification {
  id: string;
  userId: string;
  disposisiId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
