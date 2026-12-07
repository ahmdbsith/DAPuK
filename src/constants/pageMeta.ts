import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, PencilLine, PlusCircle } from "lucide-react";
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
  "/panduan-push": "Panduan setup dan troubleshooting push notifikasi.",
  "/tentang": "Informasi tentang aplikasi DAPuK.",
  "/pengguna": "Daftar akun pengguna dan hak akses per peran di sistem DAPuK.",
  "/kontak-pic": "Daftar kontak PIC untuk koordinasi.",
  "/notifikasi": "Pusat notifikasi disposisi dan tindak lanjut pengguna.",
  "/profil": "Informasi akun pengguna yang sedang login.",
  "/riwayat-saya": "Riwayat aktivitas akun yang sedang login.",
  "/diagnostik-notifikasi": "Diagnostik notifikasi in-app dan push perangkat.",
  "/status-sistem": "Kesiapan sistem, koneksi, dan status notifikasi.",
  "/pengaturan": "Informasi akun dan pengaturan aplikasi.",
};

const BASE: Record<string, PageMeta> = Object.fromEntries(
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
