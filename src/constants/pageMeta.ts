import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CalendarRange,
  Clock,
  Download,
  FileBarChart2,
  FileText,
  Flame,
  Grid3X3,
  History,
  LayoutDashboard,
  PencilLine,
  PlusCircle,
  Send,
  UserCircle2,
  Users,
} from "lucide-react";
import { MENU_GROUPS } from "./menu";

export interface PageMeta {
  title: string;
  description: string;
  icon: LucideIcon;
}

const DESCRIPTIONS: Record<string, string> = {
  "/dashboard": "Ringkasan kinerja tindak lanjut disposisi Kecamatan Sampung.",
  "/surat-masuk": "Register surat masuk yang menjadi sumber disposisi.",
  "/surat-keluar": "Register surat keluar dan tindak lanjut administrasi.",
  "/rekap-surat-keluar": "Rekapitulasi surat keluar.",
  "/disposisi": "Daftar disposisi tugas, status tindak lanjut, dan pemantauan progress.",
  "/disposisi/baru": "Buat disposisi tugas prioritas baru untuk ditindaklanjuti.",
  "/pusat-laporan": "Pusat akses laporan dan export DAPuK.",
  "/laporan": "Rekapitulasi dan laporan kinerja tindak lanjut disposisi untuk bahan monitoring/evaluasi.",
  "/laporan-bulanan": "Rekap disposisi bulanan untuk evaluasi kinerja.",
  "/laporan-keterlambatan": "Daftar disposisi terlambat/melewati tenggat.",
  "/pusat-export": "Ekspor data disposisi, pengguna, dan aktivitas.",
  "/monitoring-sla": "Monitoring tenggat waktu disposisi untuk mencegah keterlambatan tindak lanjut.",
  "/kalender-tenggat": "Kalender bulanan tenggat disposisi.",
  "/prioritas": "Daftar prioritas disposisi aktif berdasarkan urgensi.",
  "/beban-kerja-pic": "Beban kerja aktif setiap PIC.",
  "/arsip-bukti": "Arsip bukti pelaporan disposisi yang telah diunggah oleh PIC.",
  "/rekap-pic": "Rekap kinerja tindak lanjut disposisi per PIC.",
  "/detail-pic": "Detail kinerja dan beban disposisi per PIC.",
  "/matriks-bulanan": "Matriks jumlah disposisi per PIC per bulan.",
  "/kendala": "Daftar kendala pelaksanaan disposisi dan intervensi pimpinan.",
  "/template-surat": "Kelola template surat dan dokumen administrasi.",
  "/audit-trail": "Riwayat aktivitas pengguna pada sistem DAPuK.",
  "/panduan": "Panduan penggunaan aplikasi DAPuK untuk setiap level pengguna.",
  "/pengguna": "Daftar akun pengguna dan hak akses per peran di sistem DAPuK.",
  "/kontak-pic": "Daftar kontak PIC untuk koordinasi.",
  "/notifikasi": "Pusat notifikasi disposisi dan tindak lanjut pengguna.",
  "/profil": "Informasi akun pengguna yang sedang login.",
  "/riwayat-saya": "Riwayat aktivitas akun yang sedang login.",
  "/diagnostik-notifikasi": "Diagnostik notifikasi in-app dan push perangkat.",
  "/status-sistem": "Kesiapan sistem, koneksi, dan status notifikasi.",
  "/pengaturan": "Informasi akun dan pengaturan aplikasi.",
};

const EXTRA_PAGE_META: Record<string, Omit<PageMeta, "description">> = {
  "/panduan": { title: "Panduan Penggunaan", icon: BookOpen },
  "/profil": { title: "Profil Pengguna", icon: UserCircle2 },
  "/riwayat-saya": { title: "Riwayat Aktivitas Saya", icon: History },
  "/rekap-surat-keluar": { title: "Rekap Surat Keluar", icon: Send },
  "/pusat-laporan": { title: "Pusat Laporan", icon: FileBarChart2 },
  "/laporan-bulanan": { title: "Laporan Bulanan", icon: CalendarRange },
  "/laporan-keterlambatan": { title: "Laporan Keterlambatan", icon: AlertTriangle },
  "/matriks-bulanan": { title: "Matriks Bulanan per PIC", icon: Grid3X3 },
  "/pusat-export": { title: "Pusat Export", icon: Download },
  "/monitoring-sla": { title: "Monitoring SLA", icon: Clock },
  "/kalender-tenggat": { title: "Kalender Tenggat", icon: CalendarRange },
  "/prioritas": { title: "Prioritas Disposisi", icon: Flame },
  "/beban-kerja-pic": { title: "Beban Kerja PIC", icon: Users },
  "/arsip-bukti": { title: "Arsip Bukti Pelaporan", icon: FileText },
  "/rekap-pic": { title: "Rekap Kinerja per PIC", icon: Users },
  "/detail-pic": { title: "Detail Kinerja PIC", icon: Users },
  "/kendala": { title: "Kendala & Intervensi", icon: AlertTriangle },
  "/template-surat": { title: "Template Surat", icon: FileText },
  "/kontak-pic": { title: "Kontak PIC", icon: Users },
  "/diagnostik-notifikasi": { title: "Diagnostik Notifikasi", icon: Activity },
  "/status-sistem": { title: "Status Sistem", icon: Activity },
};

const MENU_PAGE_META: Record<string, PageMeta> = Object.fromEntries(
  MENU_GROUPS.flatMap((g) =>
    g.items.flatMap((item) =>
      (item.children?.length ? item.children : [item]).map((leaf) => [
        leaf.to,
        {
          title: leaf.label,
          description: DESCRIPTIONS[leaf.to] ?? "",
          icon: leaf.icon as LucideIcon,
        },
      ]),
    ),
  ),
);

const EXTRA_PAGE_DATA: Record<string, PageMeta> = Object.fromEntries(
  Object.entries(EXTRA_PAGE_META).map(([path, meta]) => [
    path,
    { ...meta, description: DESCRIPTIONS[path] ?? "" },
  ]),
);

const BASE: Record<string, PageMeta> = { ...MENU_PAGE_META, ...EXTRA_PAGE_DATA };

export function getPageMeta(pathname: string): PageMeta {
  const basePath = Object.keys(BASE)
    .filter((p) => pathname === p || pathname.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0];

  if (basePath) {
    const meta = BASE[basePath];
    if (pathname === `${basePath}/baru`) {
      return { ...meta, title: `Buat ${meta.title}`, description: `Formulir pembuatan ${meta.title.toLowerCase()} baru.`, icon: PlusCircle };
    }
    if (pathname.endsWith("/edit")) {
      return { ...meta, title: `Ubah ${meta.title}`, description: `Perbarui data ${meta.title.toLowerCase()} yang dipilih.`, icon: PencilLine };
    }
    if (pathname !== basePath) {
      return { ...meta, title: `Detail ${meta.title}`, description: `Informasi lengkap ${meta.title.toLowerCase()} yang dipilih.` };
    }
    return meta;
  }

  return {
    title: "DAPuK",
    description: "Dashboard Pantau Kinerja Kecamatan Sampung",
    icon: LayoutDashboard,
  };
}
