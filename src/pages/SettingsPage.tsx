import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  AtSign,
  BadgeCheck,
  BellOff,
  BellRing,
  Briefcase,
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Hash,
  ImagePlus,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Printer,
  Save,
  Send,
  Shield,
  ShieldCheck,
  Smartphone,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT, APP_ADDRESS, ROLE_LABELS } from "@/constants";
import { changeOwnPassword } from "@/lib/firebase/auth";
import { getDocById, patchDoc, upsertDoc } from "@/lib/firebase/firestore";
import { uploadPhotoToCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/useToast";
import { activatePush, deactivatePush, getPushPermissionState, isPushSupported, testPush } from "@/lib/push";
import {
  DEFAULT_PRINT_SETTINGS,
  KOP_BUILTIN_LOGOS,
  mergePrintSettings,
  normalizeKopLogoValue,
  resolveKopLogoSrc,
  type PrintSettings,
} from "@/lib/printSettings";

type TabKey = "profil" | "keamanan" | "notifikasi" | "cetak" | "tentang";

const TABS: {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "profil", label: "Profil", icon: User },
  { key: "keamanan", label: "Keamanan", icon: KeyRound },
  { key: "notifikasi", label: "Notifikasi", icon: BellRing },
  { key: "cetak", label: "Cetak", icon: Printer },
  { key: "tentang", label: "Tentang", icon: Info },
];

function passwordStrength(pass: string) {
  if (!pass) {
    return { score: 0, label: "Belum diisi", bar: "bg-muted", text: "text-muted-foreground" };
  }
  let score = 0;
  if (pass.length >= 4) score += 1;
  if (pass.length >= 8) score += 1;
  if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score += 1;
  if (/\d/.test(pass)) score += 1;
  if (/[^A-Za-z0-9]/.test(pass)) score += 1;

  if (score <= 1) return { score, label: "Sangat lemah", bar: "bg-red-500", text: "text-red-600 dark:text-red-400" };
  if (score === 2) return { score, label: "Lemah", bar: "bg-orange-500", text: "text-orange-600 dark:text-orange-400" };
  if (score === 3) return { score, label: "Cukup", bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" };
  if (score === 4) return { score, label: "Kuat", bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" };
  return { score, label: "Sangat kuat", bar: "bg-emerald-600", text: "text-emerald-600 dark:text-emerald-400" };
}

function InfoField({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-background p-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={`mt-0.5 break-words text-sm font-semibold text-foreground ${mono ? "font-mono text-[13px]" : ""}`}>
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

function Requirement({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-start gap-2 text-xs ${met ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
      {met ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
      <span>{children}</span>
    </li>
  );
}

export function SettingsPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<TabKey>("profil");

  // push state
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState<"activate" | "deactivate" | "test" | null>(null);
  const supported = isPushSupported();

  // password state
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passBusy, setPassBusy] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // avatar state
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // print settings
  const canEditPrint = profile?.role === "ADMIN" || profile?.role === "PIMPINAN";
  const [printSettings, setPrintSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [printLoading, setPrintLoading] = useState(true);
  const [printSaving, setPrintSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await getDocById<Record<string, unknown>>("dapuk_settings", "print");
        if (active && raw) setPrintSettings(mergePrintSettings(raw));
      } catch {
        // pakai default
      } finally {
        if (active) setPrintLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setKop = <K extends keyof PrintSettings["kop"]>(key: K, value: PrintSettings["kop"][K]) =>
    setPrintSettings((p) => ({ ...p, kop: { ...p.kop, [key]: value } }));
  const setTtd = <K extends keyof PrintSettings["tandaTangan"]>(key: K, value: PrintSettings["tandaTangan"][K]) =>
    setPrintSettings((p) => ({ ...p, tandaTangan: { ...p.tandaTangan, [key]: value } }));

  const savePrintSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditPrint) {
      toast({ title: "Akses ditolak", description: "Hanya Admin/Pimpinan yang dapat mengubah pengaturan cetak.", variant: "destructive" });
      return;
    }
    setPrintSaving(true);
    try {
      const payload = mergePrintSettings(printSettings);
      await upsertDoc("dapuk_settings", "print", payload as unknown as Record<string, unknown>);
      setPrintSettings(payload);
      toast({ title: "Pengaturan cetak disimpan", description: "Kop dan tanda tangan akan dipakai pada cetak/PDF laporan.", variant: "success" });
    } catch (error) {
      toast({ title: "Gagal menyimpan", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setPrintSaving(false);
    }
  };

  useEffect(() => {
    getPushPermissionState().then(setPermission).catch(() => setPermission("unsupported"));
  }, []);

  const refreshPermission = async () => {
    const p = await getPushPermissionState();
    setPermission(p);
    return p;
  };

  const handleActivate = async () => {
    setBusy("activate");
    try {
      await activatePush();
      await refreshPermission();
      toast({ title: "Notifikasi aktif", description: "Perangkat ini siap menerima notifikasi push DAPuK.", variant: "success" });
    } catch (error) {
      toast({ title: "Gagal mengaktifkan notifikasi", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
      await refreshPermission();
    } finally {
      setBusy(null);
    }
  };

  const handleDeactivate = async () => {
    setBusy("deactivate");
    try {
      await deactivatePush();
      await refreshPermission();
      toast({ title: "Notifikasi dinonaktifkan", description: "Langganan push perangkat ini telah dihentikan.", variant: "default" });
    } catch (error) {
      toast({ title: "Gagal menonaktifkan", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const handleTest = async () => {
    setBusy("test");
    try {
      await testPush();
      toast({ title: "Tes notifikasi dikirim", description: "Jika izin aktif, notifikasi akan muncul di perangkat ini.", variant: "success" });
    } catch (error) {
      toast({ title: "Tes gagal", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setBusy(null);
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
      setShowCurrentPass(false);
      setShowNewPass(false);
      setShowConfirmPass(false);
      toast({ title: "Password diperbarui", description: "Password akun Anda berhasil diubah.", variant: "success" });
    } catch (error) {
      toast({ title: "Gagal mengubah password", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setPassBusy(false);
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

  const permissionLabel =
    permission === "granted"
      ? "Diizinkan"
      : permission === "denied"
        ? "Diblokir"
        : permission === "unsupported"
          ? "Tidak didukung"
          : "Belum diizinkan";

  const permissionClass =
    permission === "granted"
      ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-500/30"
      : permission === "denied"
        ? "bg-red-100 text-red-700 ring-1 ring-red-600/20 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-500/30"
        : "bg-amber-100 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-500/30";

  const avatarSrc = avatarPreview || profile?.avatar || "";
  const displayName = profile?.displayName || profile?.nama || "Pengguna";
  const strength = passwordStrength(newPass);
  const confirmMatches = confirmPass.length > 0 && confirmPass === newPass;

  return (
    <div className="space-y-5">
      {/* Tab navigation */}
      <div className="rounded-xl border border-border/70 bg-card p-1 shadow-sm sm:rounded-2xl sm:p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs font-semibold transition sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "profil" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="overflow-hidden border-border/60 lg:col-span-1">
            <div className="h-28 bg-gradient-to-br from-primary via-primary to-primary/60" />
            <CardContent className="-mt-12 space-y-4 p-5">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="h-24 w-24 rounded-2xl object-cover shadow-lg ring-4 ring-card"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-primary text-2xl font-black text-primary-foreground shadow-lg ring-4 ring-card">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={avatarBusy}
                    className="absolute -bottom-2 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground shadow-sm transition hover:bg-muted disabled:opacity-60"
                    aria-label="Ubah foto profil"
                    title="Ubah foto profil"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleAvatarPick}
                  />
                </div>
                <h2 className="mt-3 text-lg font-bold text-foreground">{displayName}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{profile?.jabatan || "Jabatan belum diisi"}</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {profile ? ROLE_LABELS[profile.role] : "-"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      profile?.isActive !== false
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${profile?.isActive !== false ? "bg-emerald-500" : "bg-red-500"}`} />
                    {profile?.isActive !== false ? "Akun Aktif" : "Akun Nonaktif"}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-t border-border/60 pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Username</span>
                  <span className="font-semibold text-foreground">@{profile?.username || "-"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">NIP</span>
                  <span className="font-mono text-[13px] font-semibold text-foreground">{profile?.nip || "-"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Unit Kerja</span>
                  <span className="text-right font-semibold text-foreground">{profile?.unitKerja || "-"}</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => fileRef.current?.click()}
                disabled={avatarBusy}
              >
                <ImagePlus className="h-4 w-4" />
                {avatarBusy ? "Mengunggah..." : "Ubah Foto Profil"}
              </Button>
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                JPG, PNG, atau WebP.
              </p>
            </CardContent>
          </Card>

          <div className="space-y-5 lg:col-span-2">
            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold">Informasi Pribadi</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <InfoField icon={User} label="Nama Lengkap" value={profile?.displayName || profile?.nama} />
                <InfoField icon={AtSign} label="Username" value={profile?.username} />
                <InfoField icon={Hash} label="NIP" value={profile?.nip} mono />
                <InfoField icon={Briefcase} label="Jabatan" value={profile?.jabatan} />
                <InfoField icon={MapPin} label="Unit Kerja" value={profile?.unitKerja} />
                <InfoField icon={Mail} label="Email Sistem" value={profile?.email || (profile?.username ? `${profile.username}@dapuk.sampung` : "-")} />
                <InfoField icon={ShieldCheck} label="Peran Akses" value={profile ? ROLE_LABELS[profile.role] : "-"} />
                <InfoField icon={Building2} label="Instansi" value={`${APP_UNIT}, ${APP_ORG}`} />
              </CardContent>
            </Card>

          </div>
        </div>
      )}

      {tab === "keamanan" && (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="border-border/60 lg:col-span-3">
            <CardHeader className="pb-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <KeyRound className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle className="text-base font-semibold">Ubah Password</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label htmlFor="current-password" className="mb-1.5 block text-sm font-medium text-foreground">
                    Password Lama
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="current-password"
                      type={showCurrentPass ? "text" : "password"}
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      placeholder="Masukkan password lama"
                      autoComplete="current-password"
                      className="pl-9 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass((v) => !v)}
                      className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      aria-label={showCurrentPass ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-foreground">
                    Password Baru
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="new-password"
                      type={showNewPass ? "text" : "password"}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Masukkan password baru"
                      minLength={4}
                      autoComplete="new-password"
                      className="pl-9 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((v) => !v)}
                      className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      aria-label={showNewPass ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {newPass && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-muted-foreground">Kekuatan password</span>
                        <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
                      </div>
                      <div className="flex gap-1" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <span
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              i <= strength.score ? strength.bar : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {newPass && (
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Kriteria password
                    </p>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      <Requirement met={newPass.length >= 4}>Minimal 4 karakter</Requirement>
                      <Requirement met={newPass.length >= 8}>Disarankan 8+ karakter</Requirement>
                      <Requirement met={/[a-z]/.test(newPass) && /[A-Z]/.test(newPass)}>Huruf besar & kecil</Requirement>
                      <Requirement met={/\d/.test(newPass)}>Mengandung angka</Requirement>
                      <Requirement met={/[^A-Za-z0-9]/.test(newPass)}>Mengandung simbol</Requirement>
                    </ul>
                  </div>
                )}

                <div>
                  <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-foreground">
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirm-password"
                      type={showConfirmPass ? "text" : "password"}
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="Ulangi password baru"
                      minLength={4}
                      autoComplete="new-password"
                      className="pl-9 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((v) => !v)}
                      className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      aria-label={showConfirmPass ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPass && (
                    <p
                      className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium ${
                        confirmMatches ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {confirmMatches ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {confirmMatches ? "Konfirmasi password sesuai" : "Konfirmasi password belum sama"}
                    </p>
                  )}
                </div>

                <div className="flex justify-end border-t border-border/60 pt-4">
                  <Button type="submit" disabled={passBusy} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                    <Save className="h-4 w-4" />
                    {passBusy ? "Menyimpan..." : "Simpan Password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-5 lg:col-span-2">
            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Shield className="h-4 w-4 text-primary" /> Keamanan Akun
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed">
                    Password di-hash secara aman oleh Firebase Authentication dan tidak pernah disimpan di database.
                  </p>
                </div>
                {[
                  "Gunakan password yang unik dan tidak mudah ditebak.",
                  "Jangan bagikan akun atau password kepada orang lain.",
                  "Selalu logout setelah memakai perangkat bersama.",
                  "Periksa aktivitas akun secara berkala.",
                ].map((tip) => (
                  <div key={tip} className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/20 p-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <p className="text-xs leading-relaxed">{tip}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Perubahan Data Akun
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  Nama, NIP, jabatan, unit kerja, peran, dan status diubah Administrator melalui menu{" "}
                  <span className="font-semibold text-foreground">Pengguna</span>.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "notifikasi" && (
        <div className="space-y-5">
          <Card className="border-border/60">
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <BellRing className="h-5 w-5" />
                  </span>
                  <div>
                    <CardTitle className="text-base font-semibold">Notifikasi Push Perangkat</CardTitle>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${permissionClass}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {permissionLabel}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/60 bg-background p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Smartphone className="h-4 w-4" />
                    <p className="text-[11px] font-semibold uppercase tracking-wide">Dukungan Browser</p>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-foreground">{supported ? "Didukung" : "Tidak didukung"}</p>
                </div>
                <div className="rounded-xl border border-border/60 bg-background p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BellRing className="h-4 w-4" />
                    <p className="text-[11px] font-semibold uppercase tracking-wide">Izin Notifikasi</p>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-foreground">{permissionLabel}</p>
                </div>
                <div className="rounded-xl border border-border/60 bg-background p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Send className="h-4 w-4" />
                    <p className="text-[11px] font-semibold uppercase tracking-wide">Mode Pengiriman</p>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-foreground">Web Push / FCM</p>
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-border/60 pt-4 sm:flex-row sm:flex-wrap">
                <Button
                  onClick={handleActivate}
                  disabled={!supported || busy !== null}
                  className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <BellRing className="h-4 w-4" />
                  {busy === "activate" ? "Mengaktifkan..." : "Aktifkan Notifikasi"}
                </Button>
                <Button variant="outline" onClick={handleTest} disabled={!supported || busy !== null} className="gap-2">
                  <Send className="h-4 w-4" />
                  {busy === "test" ? "Mengirim..." : "Tes Notifikasi"}
                </Button>
                <Button variant="outline" onClick={handleDeactivate} disabled={!supported || busy !== null} className="gap-2">
                  <BellOff className="h-4 w-4" />
                  {busy === "deactivate" ? "Memproses..." : "Nonaktifkan Perangkat Ini"}
                </Button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Izin notifikasi diminta otomatis setiap kali Anda login. Tombol di atas digunakan
                untuk mengaktifkan ulang atau menguji perangkat ini.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <FileText className="h-4 w-4 text-primary" /> Notifikasi yang Akan Diterima
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { icon: FileText, title: "Disposisi Baru", desc: "Saat disposisi baru masuk atau diteruskan kepada Anda." },
                { icon: CalendarClock, title: "Pengingat Tenggat", desc: "Saat tenggat tindak lanjut mendekati batas waktu." },
                { icon: BellRing, title: "Perubahan Status", desc: "Saat status atau progres tindak lanjut diperbarui." },
              ].map((item) => (
                <div key={item.title} className="rounded-lg border border-border/60 bg-muted/20 p-2.5 sm:rounded-xl sm:p-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-8 sm:w-8">
                    <item.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <p className="mt-1.5 text-[11px] font-semibold leading-tight text-foreground sm:mt-2 sm:text-sm">{item.title}</p>
                  <p className="mt-1 hidden text-xs leading-relaxed text-muted-foreground sm:block">{item.desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "cetak" && (
        <form onSubmit={savePrintSettings} className="space-y-5">
          <Card className="border-border/60">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Printer className="h-4 w-4 text-primary" /> Kop & Pengaturan Cetak Laporan
                  </CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Atur kop surat dan tanda tangan untuk preview/cetak PDF laporan disposisi.
                  </p>
                </div>
                {!canEditPrint && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    Hanya Admin/Pimpinan
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Logo Kiri (Kop)</label>
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/30 p-1">
                      {resolveKopLogoSrc(printSettings.kop.logoLeftUrl) ? (
                        <img src={resolveKopLogoSrc(printSettings.kop.logoLeftUrl)} alt="Logo kiri" className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">Kosong</span>
                      )}
                    </div>
                    <select
                      value={normalizeKopLogoValue(printSettings.kop.logoLeftUrl) || printSettings.kop.logoLeftUrl}
                      onChange={(e) => setKop("logoLeftUrl", e.target.value)}
                      disabled={!canEditPrint || printLoading}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">(Tanpa logo)</option>
                      {KOP_BUILTIN_LOGOS.map((l) => (
                        <option key={l.key} value={l.key}>{l.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Logo Kanan (Opsional)</label>
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/30 p-1">
                      {resolveKopLogoSrc(printSettings.kop.logoRightUrl) ? (
                        <img src={resolveKopLogoSrc(printSettings.kop.logoRightUrl)} alt="Logo kanan" className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">Kosong</span>
                      )}
                    </div>
                    <select
                      value={normalizeKopLogoValue(printSettings.kop.logoRightUrl) || printSettings.kop.logoRightUrl}
                      onChange={(e) => setKop("logoRightUrl", e.target.value)}
                      disabled={!canEditPrint || printLoading}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">(Tanpa logo)</option>
                      {KOP_BUILTIN_LOGOS.map((l) => (
                        <option key={l.key} value={l.key}>{l.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={printSettings.kop.showLogo}
                  onChange={(e) => setKop("showLogo", e.target.checked)}
                  disabled={!canEditPrint || printLoading}
                  className="h-4 w-4 rounded border-border"
                />
                Tampilkan logo pada kop
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Instansi Baris 1</label>
                  <Input value={printSettings.kop.instansi1} onChange={(e) => setKop("instansi1", e.target.value)} disabled={!canEditPrint || printLoading} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Instansi Baris 2</label>
                  <Input value={printSettings.kop.instansi2} onChange={(e) => setKop("instansi2", e.target.value)} disabled={!canEditPrint || printLoading} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Subjudul / Nama Sistem</label>
                  <Input value={printSettings.kop.sub} onChange={(e) => setKop("sub", e.target.value)} disabled={!canEditPrint || printLoading} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">Alamat (opsional)</label>
                  <Input value={printSettings.kop.alamat} onChange={(e) => setKop("alamat", e.target.value)} disabled={!canEditPrint || printLoading} placeholder="Alamat kantor" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold">Tanda Tangan Laporan</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Kosongkan nama/NIP jika ingin diisi manual setelah cetak.</p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">Kota</label>
                <Input value={printSettings.tandaTangan.kota} onChange={(e) => setTtd("kota", e.target.value)} disabled={!canEditPrint || printLoading} placeholder="Sampung" />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">Jabatan</label>
                <Input value={printSettings.tandaTangan.jabatan} onChange={(e) => setTtd("jabatan", e.target.value)} disabled={!canEditPrint || printLoading} placeholder="Camat Sampung" />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">Nama Pejabat</label>
                <Input value={printSettings.tandaTangan.nama} onChange={(e) => setTtd("nama", e.target.value)} disabled={!canEditPrint || printLoading} placeholder="(Kosongkan jika perlu)" />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">NIP</label>
                <Input value={printSettings.tandaTangan.nip} onChange={(e) => setTtd("nip", e.target.value)} disabled={!canEditPrint || printLoading} placeholder="(Kosongkan jika perlu)" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold">Footer Dokumen</CardTitle>
            </CardHeader>
            <CardContent>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">Teks Footer</label>
              <Input value={printSettings.footer} onChange={(e) => setPrintSettings((p) => ({ ...p, footer: e.target.value }))} disabled={!canEditPrint || printLoading} placeholder="Dicetak dari sistem DAPuK Kecamatan Sampung" />
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-2">
            <Button type="submit" disabled={!canEditPrint || printSaving || printLoading} className="gap-2">
              <Save className="h-4 w-4" />
              {printSaving ? "Menyimpan..." : "Simpan Pengaturan Cetak"}
            </Button>
          </div>
        </form>
      )}

      {tab === "tentang" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="border-border/60 lg:col-span-2">
            <CardHeader className="pb-4">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                  <Building2 className="h-6 w-6" />
                </span>
                <div>
                  <CardTitle className="text-base font-semibold">
                    {APP_NAME} — {APP_FULL_NAME}
                  </CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              {[
                { label: "Nama Aplikasi", value: `${APP_NAME} – ${APP_FULL_NAME}` },
                { label: "Instansi", value: APP_ORG },
                { label: "Unit Kerja", value: APP_UNIT },
                { label: "Alamat", value: APP_ADDRESS },
                { label: "Dasar SOP", value: "SOP No. 065/01/SOP-DAPUK/405.30.08/2026" },
                { label: "Versi Aplikasi", value: "v1.0.0" },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex flex-col gap-1 border-b border-border/40 py-2.5 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                  <span className="shrink-0 text-sm text-muted-foreground">{r.label}</span>
                  <span className="text-sm font-semibold text-foreground sm:text-right">{r.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-5 lg:col-span-1">
            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Code2 className="h-4 w-4 text-primary" /> Pengembang
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-semibold text-foreground">Ahmad Basith, S.Tr.I.P</p>
                <div className="mt-3 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground">
                  <p className="flex items-center justify-between gap-2">
                    <span>Lisensi</span>
                    <span className="font-semibold text-foreground">MIT</span>
                  </p>
                  <p className="mt-1 flex items-center justify-between gap-2">
                    <span>Status</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Produksi
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Keamanan Data
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                Firebase Firestore dengan akses berbasis peran. Foto dan lampiran melalui Cloudinary.
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/60 lg:col-span-3">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Users className="h-4 w-4 text-primary" /> Peran & Tanggung Jawab
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              {[
                {
                  role: "Pimpinan",
                  icon: BadgeCheck,
                  desc: "Membuat disposisi, memilih PIC, dan memantau statistik keseluruhan.",
                },
                {
                  role: "Administrator",
                  icon: Shield,
                  desc: "Verifikasi disposisi, menetapkan PIC, arahan, tenggat, dan mengelola pengguna.",
                },
                {
                  role: "PIC",
                  icon: User,
                  desc: "Memperbarui progres, kendala, bukti laporan, dan melihat statistik pribadi.",
                },
              ].map((item) => (
                <div key={item.role} className="rounded-xl border border-border/60 bg-background p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <p className="mt-2 text-sm font-semibold text-foreground">{item.role}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/60 lg:col-span-3">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <FileText className="h-4 w-4 text-primary" /> Statistik yang Dipantau
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {[
                { label: "Jumlah Disposisi", tone: "bg-slate-500" },
                { label: "Tertindaklanjuti", tone: "bg-emerald-500" },
                { label: "Tidak Tertindaklanjuti", tone: "bg-amber-500" },
                { label: "TL Tepat Waktu", tone: "bg-sky-500" },
                { label: "TL Melebihi Waktu", tone: "bg-rose-500" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex min-h-[92px] flex-col justify-between rounded-xl border border-border/60 bg-muted/20 p-3.5"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${item.tone}`} aria-hidden="true" />
                  <p className="mt-4 text-[13px] font-semibold leading-snug text-foreground">
                    {item.label}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
