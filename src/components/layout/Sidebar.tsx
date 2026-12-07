import { memo, useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { MENU_GROUPS, type AppMenuItem } from "@/constants/menu";
import { APP_NAME, APP_UNIT, ROLE_LABELS } from "@/constants";
import type { UserRole } from "@/types";

const NavItem = memo(
  ({
    to,
    icon: Icon,
    label,
    badge = 0,
    isCollapsed,
    pathname,
    onNavigate,
  }: {
    to: string;
    icon: AppMenuItem["icon"];
    label: string;
    badge?: number;
    isCollapsed: boolean;
    pathname: string;
    onNavigate?: () => void;
  }) => {
    const active =
      to === "/disposisi"
        ? pathname === "/disposisi" || (pathname.startsWith("/disposisi/") && pathname !== "/disposisi/baru")
        : pathname === to || pathname.startsWith(to + "/");

    return (
      <NavLink
        to={to}
        title={isCollapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(
          "group relative my-1 flex items-center rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-all duration-300",
          isCollapsed ? "justify-center" : "gap-3",
          active
            ? "bg-gradient-to-r from-amber-400/20 to-transparent font-bold text-white"
            : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-100",
        )}
      >
        {active && (
          <div
            className={cn(
              "absolute left-0 top-1/2 -translate-y-1/2 rounded-r-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]",
              isCollapsed ? "h-5 w-1" : "h-6 w-1.5",
            )}
          />
        )}
        <Icon
          className={cn(
            "h-5 w-5 shrink-0 transition-all duration-300",
            active ? "text-amber-300" : "text-slate-400 group-hover:text-slate-200",
          )}
        />
        {!isCollapsed && <span className="flex-1 truncate tracking-wide">{label}</span>}
        {badge > 0 && (
          <span
            className={cn(
              "flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
              active ? "bg-amber-400 text-slate-900" : "bg-red-500 text-white",
              isCollapsed && "absolute -right-1 -top-1 h-4 min-w-[16px] px-1 text-[8px] ring-2 ring-sidebar",
            )}
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </NavLink>
    );
  },
);
NavItem.displayName = "NavItem";

const NavGroupLabel = memo(({ children, isCollapsed }: { children: React.ReactNode; isCollapsed: boolean }) => {
  if (isCollapsed) return <div className="my-3 border-t border-slate-800/80" />;
  return (
    <div className="mb-2 mt-6 select-none px-3 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
      {children}
    </div>
  );
});
NavGroupLabel.displayName = "NavGroupLabel";

interface SidebarProps {
  role: UserRole;
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

export function Sidebar({ role, collapsed, onToggle, onNavigate }: SidebarProps) {
  const { pathname } = useLocation();
  const { profile, logout } = useAuth();
  const { unreadCountForCurrentUser } = useDapuk();
  const [isCollapsed, setIsCollapsed] = useState(collapsed);

  useEffect(() => setIsCollapsed(collapsed), [collapsed]);

  const filteredGroups = useMemo(() => {
    return MENU_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.roles || item.roles.includes(role)),
    })).filter((g) => g.items.length > 0);
  }, [role]);

  return (
    <aside
      className={cn(
        "relative flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out",
        isCollapsed ? "w-[78px]" : "w-[272px]",
      )}
    >
      {/* Header / Brand */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-lg shadow-black/20 ring-1 ring-white/10 dark:bg-slate-800">
          <img src="/dapuk.svg" alt="Logo DAPuK" className="h-full w-full object-contain dark:invert" />
        </div>
        {!isCollapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-wide text-white">
              {APP_NAME} <span className="text-amber-400">Sampung</span>
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-400">
              {APP_UNIT}
            </p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="custom-scrollbar flex-1 overflow-y-auto px-3 py-3">
        {filteredGroups.map((group) => (
          <div key={group.group}>
            <NavGroupLabel isCollapsed={isCollapsed}>{group.group}</NavGroupLabel>
            {group.items.map((item) => (
              <NavItem
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                badge={item.badgeKey === "disposisi" ? unreadCountForCurrentUser : 0}
                isCollapsed={isCollapsed}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-slate-800/80 p-3">
        <div className={cn("flex items-center gap-3 rounded-xl bg-slate-800/40 p-2.5", isCollapsed && "justify-center p-2")}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 text-sm font-bold text-white">
            {(profile?.displayName ?? "U").charAt(0)}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{profile?.displayName ?? "-"}</p>
              <p className="truncate text-[10px] font-medium text-amber-300/90">
                {profile ? ROLE_LABELS[profile.role] : "-"}
              </p>
            </div>
          )}
          {!isCollapsed && (
            <button
              onClick={() => void logout()}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-700 hover:text-white"
              title="Keluar"
              aria-label="Keluar dari akun"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 z-10 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#0B1121] text-slate-400 shadow hover:text-white md:flex"
        aria-label={isCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
      >
        {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>
    </aside>
  );
}
