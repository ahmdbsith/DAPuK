import {
  LayoutDashboard,
  ClipboardList,
  Mail,
  Send,
  Settings,
  FilePlus2,
  BookOpen,
  FileBarChart2,
  History,
  Users,
  Bell,
  BellRing,
  UserCircle2,
  AlarmClock,
  FolderOpen,
  MessageSquareWarning,
  FileText,
  ServerCog,
  Download,
  CalendarRange,
  CalendarDays,
  Phone,
  AlertTriangle,
  Flame,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types";

export interface AppMenuItem {
  to: string;
  icon: LucideIcon;
  label: string;
  roles?: UserRole[]; // if omitted, all roles
  badgeKey?: "disposisi";
  children?: AppMenuItem[];
}

export interface AppMenuGroup {
  group: string;
  items: AppMenuItem[];
}

export const MENU_GROUPS: AppMenuGroup[] = [
  {
    group: "Utama",
    items: [
      { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { to: "/surat-masuk", icon: Mail, label: "Surat Masuk" },
      { to: "/surat-keluar", icon: Send, label: "Surat Keluar" },
      { to: "/rekap-surat-keluar", icon: FileBarChart2, label: "Rekap Surat Keluar" },
      { to: "/disposisi", icon: ClipboardList, label: "Disposisi", badgeKey: "disposisi" },
      { to: "/notifikasi", icon: Bell, label: "Notifikasi" },
      {
        to: "/disposisi/baru",
        icon: FilePlus2,
        label: "Buat Disposisi",
        roles: ["PIMPINAN", "ADMIN"],
      },
    ],
  },
  {
    group: "Laporan",
    items: [
      { to: "/pusat-laporan", icon: FileBarChart2, label: "Pusat Laporan" },
      { to: "/laporan", icon: FileBarChart2, label: "Laporan" },
      { to: "/laporan-bulanan", icon: CalendarRange, label: "Laporan Bulanan" },
      { to: "/laporan-keterlambatan", icon: AlertTriangle, label: "Laporan Keterlambatan" },
      { to: "/pusat-export", icon: Download, label: "Pusat Export" },
      { to: "/monitoring-sla", icon: AlarmClock, label: "Monitoring SLA" },
      { to: "/kalender-tenggat", icon: CalendarDays, label: "Kalender Tenggat" },
      { to: "/prioritas", icon: Flame, label: "Prioritas" },
      { to: "/beban-kerja-pic", icon: Users, label: "Beban Kerja PIC" },
      { to: "/arsip-bukti", icon: FolderOpen, label: "Arsip Bukti" },
      { to: "/rekap-pic", icon: Users, label: "Rekap per PIC" },
      { to: "/detail-pic", icon: UserCircle2, label: "Detail PIC" },
      { to: "/matriks-bulanan", icon: CalendarRange, label: "Matriks Bulanan" },
      { to: "/kendala", icon: MessageSquareWarning, label: "Kendala" },
      { to: "/audit-trail", icon: History, label: "Aktivitas" },
      { to: "/template-surat", icon: FileText, label: "Template Surat" },
      { to: "/panduan", icon: BookOpen, label: "Panduan" },
      { to: "/panduan-push", icon: BellRing, label: "Panduan Push" },
      { to: "/tentang", icon: ShieldCheck, label: "Tentang Sistem" },
    ],
  },
  {
    group: "Sistem",
    items: [
      { to: "/pengguna", icon: Users, label: "Pengguna", roles: ["PIMPINAN", "ADMIN"] },
      { to: "/profil", icon: UserCircle2, label: "Profil Saya" },
      { to: "/riwayat-saya", icon: History, label: "Riwayat Saya" },
      { to: "/diagnostik-notifikasi", icon: BellRing, label: "Diagnostik Notifikasi" },
      { to: "/status-sistem", icon: ServerCog, label: "Status Sistem" },
      { to: "/pengaturan", icon: Settings, label: "Pengaturan" },
    ],
  },
];

export const ALL_MENU_ITEMS: AppMenuItem[] = MENU_GROUPS.flatMap((g) =>
  g.items.flatMap((item) => (item.children?.length ? item.children : [item])),
);
