import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu, Moon, Sun, Maximize, Minimize,
  LogOut, User as UserIcon, ShieldCheck, UserCog, UserRound, WifiOff,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { ROLE_LABELS } from "@/constants";
import { getPageMeta } from "@/constants/pageMeta";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import type { UserRole } from "@/types";

interface TopbarProps {
  onMobileMenuToggle?: () => void;
}

const roleIcon: Record<UserRole, React.ElementType> = {
  PIMPINAN: ShieldCheck,
  ADMIN: UserCog,
  PIC: UserRound,
};

const roleBadgeClass: Record<UserRole, string> = {
  PIMPINAN: "bg-amber-100 text-amber-800 border-amber-200",
  ADMIN: "bg-sky-100 text-sky-800 border-sky-200",
  PIC: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function Topbar({ onMobileMenuToggle }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const { offline } = useNetworkStatus();

  const pageInfo = getPageMeta(location.pathname);
  const PageIcon = pageInfo.icon;

  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggleDarkMode = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("dapuk-theme", next ? "dark" : "light");
  };

  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => undefined);
    else document.exitFullscreen().catch(() => undefined);
  };

  const [profileDialog, setProfileDialog] = useState(false);
  const displayName = profile?.displayName ?? "Pengguna";
  const role = profile?.role ?? "PIC";
  const roleLabel = ROLE_LABELS[role];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="relative z-40 flex w-full shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-3 py-3 shadow-sm backdrop-blur-xl sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        {onMobileMenuToggle && (
          <Button variant="ghost" size="icon" onClick={onMobileMenuToggle} className="mr-1 h-9 w-9 shrink-0 rounded-lg p-0 hover:bg-accent/40 md:hidden" aria-label="Buka menu">
            <Menu className="h-5 w-5 text-foreground" />
          </Button>
        )}
        <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:flex">
          <PageIcon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-base font-extrabold leading-tight tracking-tight text-foreground">{pageInfo.title}</h2>
          </div>
          <div className="mt-0.5 hidden items-center gap-2 md:flex">
            <p className="truncate text-xs font-medium text-muted-foreground">{pageInfo.description}</p>
          </div>
          {offline && <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700 sm:hidden"><WifiOff className="h-3 w-3" /> Offline</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        {offline && (
          <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800" title="Koneksi internet terputus. Data tersimpan akan ditampilkan, aksi baru akan dikirim saat online.">
            <WifiOff className="h-3.5 w-3.5" /> Offline
          </div>
        )}
        <Button variant="outline" size="icon" onClick={toggleFullscreen} className="hidden h-10 w-10 shrink-0 rounded-xl border-border/70 bg-background hover:bg-muted sm:flex" title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"} aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}>
          {isFullscreen ? <Minimize className="h-4 w-4 text-muted-foreground" /> : <Maximize className="h-4 w-4 text-muted-foreground" />}
        </Button>

        <Button variant="outline" size="icon" onClick={toggleDarkMode} className="h-10 w-10 shrink-0 rounded-xl border-border/70 bg-background hover:bg-muted" title={isDark ? "Mode Terang" : "Mode Gelap"} aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}>
          {isDark ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
        </Button>

        <NotificationBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex shrink-0 items-center gap-2 rounded-xl border border-border/70 bg-background p-1 transition-all hover:bg-muted focus:outline-none sm:px-2.5" aria-label="Menu profil">
              {profile?.avatar ? (
                <img src={profile.avatar} alt={displayName} className="h-8 w-8 rounded-lg object-cover ring-1 ring-border/50" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0f2a4a] to-[#1e4d7b] text-xs font-black uppercase text-white shadow-sm">
                  {displayName.charAt(0)}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <p className="max-w-[130px] truncate text-xs font-bold leading-tight text-foreground">{displayName}</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase leading-none tracking-wider text-muted-foreground">{ROLE_LABELS[role]}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="z-[100] w-56 rounded-xl border-border/70 bg-popover p-1.5 shadow-2xl">
            <DropdownMenuLabel className="px-2.5 py-2">
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground">{displayName}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{roleLabel}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setProfileDialog(true)} className="cursor-pointer gap-2 rounded-md py-2 text-xs font-semibold">
              <UserIcon className="h-4 w-4" /> Profil Pengguna
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void handleLogout()} className="cursor-pointer gap-2 rounded-md py-2 text-xs font-bold text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={profileDialog} onOpenChange={setProfileDialog}>
        <DialogContent className="z-[100] max-w-sm rounded-2xl border-border/70 bg-popover shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" /> Profil Pengguna
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {[
              { label: "Nama Lengkap", value: displayName },
              { label: "NIP", value: profile?.nip ?? "-" },
              { label: "Jabatan", value: profile?.jabatan ?? "-" },
              { label: "Unit Kerja", value: profile?.unitKerja ?? "-" },
              { label: "Peran Akses", value: roleLabel },
            ].map((item) => (
              <div key={item.label} className="space-y-1.5">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <div className="rounded-lg border border-border/50 bg-muted/40 p-2.5 text-sm font-semibold">{item.value}</div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
