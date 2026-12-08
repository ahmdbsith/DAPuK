import {
  LayoutDashboard,
  ClipboardList,
  Mail,
  Send,
  Settings,
  FileBarChart2,
  History,
  Users,
  Bell,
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
      { to: "/disposisi", icon: ClipboardList, label: "Disposisi", badgeKey: "disposisi" },
      { to: "/surat-masuk", icon: Mail, label: "Surat Masuk", roles: ["ADMIN"] },
      { to: "/surat-keluar", icon: Send, label: "Surat Keluar", roles: ["ADMIN"] },
      { to: "/notifikasi", icon: Bell, label: "Notifikasi" },
    ],
  },
  {
    group: "Laporan",
    items: [
      { to: "/laporan", icon: FileBarChart2, label: "Laporan", roles: ["ADMIN"] },
      { to: "/audit-trail", icon: History, label: "Aktivitas", roles: ["ADMIN", "PIMPINAN"] },
    ],
  },
  {
    group: "Sistem",
    items: [
      { to: "/pengguna", icon: Users, label: "Pengguna", roles: ["ADMIN"] },
      { to: "/pengaturan", icon: Settings, label: "Pengaturan", roles: ["ADMIN"] },
    ],
  },
];
