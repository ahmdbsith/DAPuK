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
      { to: "/surat-masuk", icon: Mail, label: "Surat Masuk" },
      { to: "/surat-keluar", icon: Send, label: "Surat Keluar" },
      { to: "/notifikasi", icon: Bell, label: "Notifikasi" },
    ],
  },
  {
    group: "Laporan",
    items: [
      { to: "/laporan", icon: FileBarChart2, label: "Laporan" },
      { to: "/audit-trail", icon: History, label: "Aktivitas" },
    ],
  },
  {
    group: "Sistem",
    items: [
      { to: "/pengguna", icon: Users, label: "Pengguna", roles: ["PIMPINAN", "ADMIN"] },
      { to: "/pengaturan", icon: Settings, label: "Pengaturan" },
    ],
  },
];

export const ALL_MENU_ITEMS: AppMenuItem[] = MENU_GROUPS.flatMap((g) =>
  g.items.flatMap((item) => (item.children?.length ? item.children : [item])),
);
