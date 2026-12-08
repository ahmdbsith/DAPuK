import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu, Moon, Sun, Maximize, Minimize,
  LogOut, User as UserIcon, WifiOff,
  Camera, ChevronDown, KeyRound, Save, ImagePlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS } from "@/constants";
import { getPageMeta } from "@/constants/pageMeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { toast } from "@/hooks/useToast";
import { changeOwnPassword } from "@/lib/firebase/auth";
import { patchDoc } from "@/lib/firebase/firestore";
import { uploadPhotoToCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

interface TopbarProps {
  onMobileMenuToggle?: () => void;
}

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
    localStorage.setItem("theme", next ? "dark" : "light");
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
  const [showPassword, setShowPassword] = useState(false);
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passBusy, setPassBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const displayName = profile?.displayName ?? "Pengguna";
  const role = profile?.role ?? "PIC";
  const roleLabel = ROLE_LABELS[role];
  const avatarSrc = avatarPreview || profile?.avatar || "";

  const handleLogout = async () => {
    setLoggingOut(true);
    await new Promise((r) => setTimeout(r, 350));
    await logout();
    navigate("/login");
  };

  const resetProfileDialog = (open: boolean) => {
    setProfileDialog(open);
    if (!open) {
      setShowPassword(false);
      setNewPass("");
      setConfirmPass("");
      setAvatarPreview(null);
    }
  };

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !profile) return;
    if (!isCloudinaryConfigured) {
      toast({ title: "Cloudinary belum dikonfigurasi", description: "Upload foto profil belum tersedia.", variant: "destructive" });
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setAvatarPreview(localUrl);
    setAvatarBusy(true);
    try {
      const uploaded = await uploadPhotoToCloudinary(file, "dapuk/avatars");
      await patchDoc("dapuk_users", profile.uid, { avatar: uploaded.secure_url });
      setAvatarPreview(uploaded.secure_url ?? null);
      toast({ title: "Foto profil diperbarui", description: "Foto profil berhasil disimpan.", variant: "success" });
    } catch (error) {
      setAvatarPreview(null);
      toast({ title: "Gagal mengunggah foto", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass) {
      toast({ title: "Password lama diperlukan", description: "Masukkan password lama untuk verifikasi.", variant: "destructive" });
      return;
    }
    if (!newPass || newPass.length < 4) {
      toast({ title: "Password tidak valid", description: "Password minimal 4 karakter.", variant: "destructive" });
      return;
    }
    if (newPass !== confirmPass) {
      toast({ title: "Password tidak sama", description: "Konfirmasi password harus sama.", variant: "destructive" });
      return;
    }
    setPassBusy(true);
    try {
      await changeOwnPassword(currentPass, newPass);
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setShowPassword(false);
      toast({ title: "Password diperbarui", description: "Password akun Anda berhasil diubah.", variant: "success" });
    } catch (error) {
      toast({ title: "Gagal mengubah password", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setPassBusy(false);
    }
  };

  return (
    <div className="relative z-40 flex w-full shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-3 py-3 shadow-sm backdrop-blur-xl sm:px-5">
      {loggingOut && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-background/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-card px-8 py-6 shadow-xl">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
            <p className="text-sm font-semibold text-foreground">Keluar dari DAPuK...</p>
          </div>
        </div>
      )}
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
            <DropdownMenuItem onClick={() => setLogoutConfirmOpen(true)} className="cursor-pointer gap-2 rounded-md py-2 text-xs font-bold text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={profileDialog} onOpenChange={resetProfileDialog}>
        <DialogContent className="z-[100] max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto rounded-2xl border-border/70 bg-popover shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" /> Profil Pengguna
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="relative shrink-0">
                {avatarSrc ? (
                  <img src={avatarSrc} alt={displayName} className="h-16 w-16 rounded-2xl object-cover ring-2 ring-border" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0f2a4a] text-xl font-black text-white">
                    {displayName.charAt(0)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={avatarBusy}
                  className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-sm hover:bg-muted disabled:opacity-60"
                  aria-label="Ubah foto profil"
                  title="Ubah foto profil"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarPick} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{roleLabel}</p>
                <Button type="button" variant="ghost" size="sm" className="mt-2 h-7 gap-1.5 px-2 text-xs" onClick={() => fileRef.current?.click()} disabled={avatarBusy}>
                  <ImagePlus className="h-3.5 w-3.5" /> {avatarBusy ? "Mengunggah..." : "Ganti Foto"}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Nama Lengkap", value: displayName },
                { label: "Username", value: profile?.username ?? "-" },
                { label: "NIP", value: profile?.nip ?? "-" },
                { label: "Jabatan", value: profile?.jabatan ?? "-" },
                { label: "Unit Kerja", value: profile?.unitKerja ?? "-" },
                { label: "Peran Akses", value: roleLabel },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                  <div className="rounded-lg border border-border/50 bg-muted/30 px-2.5 py-2 text-sm font-medium text-foreground">{item.value}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border/60">
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <KeyRound className="h-4 w-4 text-primary" /> Ubah Password
                </span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showPassword ? "rotate-180" : ""}`} />
              </button>
              {showPassword && (
                <div className="border-t border-border/60 px-3 pb-3 pt-3">
                  <form onSubmit={handleChangePassword} className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-muted-foreground">Password Lama</label>
                      <Input type="password" value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} placeholder="Password lama" autoComplete="current-password" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-muted-foreground">Password Baru</label>
                      <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Password baru" minLength={4} autoComplete="new-password" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-muted-foreground">Konfirmasi Password</label>
                      <Input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="Ulangi password" minLength={4} autoComplete="new-password" />
                    </div>
                    <Button type="submit" disabled={passBusy} size="sm" className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                      <Save className="h-3.5 w-3.5" /> {passBusy ? "Menyimpan..." : "Simpan Password"}
                    </Button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Keluar dari Aplikasi"
        description="Anda akan keluar dari sesi DAPuK. Lanjutkan?"
        confirmLabel="Keluar"
        cancelLabel="Batal"
        variant="destructive"
        onConfirm={async () => { setLogoutConfirmOpen(false); await handleLogout(); }}
      />
    </div>
  );
}
