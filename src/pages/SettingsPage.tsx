import { useEffect, useRef, useState } from "react";
import { Building2, User, Info, BellRing, BellOff, Send, KeyRound, Camera, Shield, Save, ImagePlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT, APP_ADDRESS, ROLE_LABELS } from "@/constants";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { changeOwnPassword } from "@/lib/firebase/auth";
import { patchDoc } from "@/lib/firebase/firestore";
import { uploadPhotoToCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/useToast";
import { activatePush, deactivatePush, getPushPermissionState, isPushSupported, testPush } from "@/lib/push";

type TabKey = "profil" | "keamanan" | "notifikasi" | "tentang";

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "profil", label: "Profil", icon: User },
  { key: "keamanan", label: "Keamanan", icon: KeyRound },
  { key: "notifikasi", label: "Notifikasi", icon: BellRing },
  { key: "tentang", label: "Tentang", icon: Info },
];

export function SettingsPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<TabKey>("profil");

  // push state
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState<"activate" | "deactivate" | "test" | null>(null);
  const supported = isPushSupported();

  // password state
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passBusy, setPassBusy] = useState(false);

  // avatar state
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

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
      await changeOwnPassword(newPass);
      setNewPass("");
      setConfirmPass("");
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

  const permissionLabel = permission === "granted" ? "Diizinkan" : permission === "denied" ? "Diblokir" : permission === "unsupported" ? "Tidak didukung" : "Belum diizinkan";
  const permissionClass = permission === "granted" ? "bg-emerald-100 text-emerald-800" : permission === "denied" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
  const avatarSrc = avatarPreview || profile?.avatar || "";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Sistem</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Pengaturan</h1>
        <p className="mt-1 text-sm text-muted-foreground">Kelola profil, keamanan, notifikasi, dan informasi aplikasi.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border/60 bg-muted/30 p-1">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex min-w-max items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {tab === "profil" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="border-border/60 lg:col-span-1">
            <CardContent className="p-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  {avatarSrc ? (
                    <img src={avatarSrc} alt={profile?.displayName || "Profil"} className="h-24 w-24 rounded-2xl object-cover ring-2 ring-border" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#0f2a4a] text-2xl font-black text-white">
                      {(profile?.displayName || "U").charAt(0)}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={avatarBusy}
                    className="absolute -bottom-2 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground shadow-sm hover:bg-muted disabled:opacity-60"
                    aria-label="Ubah foto profil"
                    title="Ubah foto profil"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarPick} />
                </div>
                <h2 className="mt-4 text-lg font-bold text-foreground">{profile?.displayName || "-"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{profile?.jabatan || "-"}</p>
                <span className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {profile ? ROLE_LABELS[profile.role] : "-"}
                </span>
                <Button variant="outline" size="sm" className="mt-4 gap-2" onClick={() => fileRef.current?.click()} disabled={avatarBusy}>
                  <ImagePlus className="h-4 w-4" /> {avatarBusy ? "Mengunggah..." : "Ubah Foto Profil"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Detail Akun</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Nama", value: profile?.displayName ?? "-" },
                { label: "Username", value: profile?.username ?? "-" },
                { label: "Email Sistem", value: profile?.email ?? (profile?.username ? `${profile.username}@dapuk.sampung` : "-") },
                { label: "NIP", value: profile?.nip ?? "-" },
                { label: "Jabatan", value: profile?.jabatan ?? "-" },
                { label: "Unit Kerja", value: profile?.unitKerja ?? "-" },
                { label: "Peran", value: profile ? ROLE_LABELS[profile.role] : "-" },
              ].map((r) => (
                <div key={r.label} className="rounded-xl border border-border/60 bg-background p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{r.label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-foreground">{r.value}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "keamanan" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="h-4 w-4 text-primary" /> Ubah Password</CardTitle>
              <p className="text-sm text-muted-foreground">Gunakan password minimal 4 karakter.</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Password Baru</label>
                  <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Masukkan password baru" minLength={4} autoComplete="new-password" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Konfirmasi Password</label>
                  <Input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="Ulangi password baru" minLength={4} autoComplete="new-password" />
                </div>
                <Button type="submit" disabled={passBusy} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                  <Save className="h-4 w-4" /> {passBusy ? "Menyimpan..." : "Simpan Password"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold"><Shield className="h-4 w-4 text-primary" /> Keamanan Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="font-medium text-foreground">Saran keamanan</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
                  <li>Gunakan password yang tidak mudah ditebak.</li>
                  <li>Jangan bagikan akun kepada orang lain.</li>
                  <li>Logout setelah menggunakan perangkat bersama.</li>
                </ul>
              </div>
              <div className="rounded-xl border border-border/60 p-3">
                <p className="font-medium text-foreground">Perubahan data akun</p>
                <p className="mt-1 text-xs">Perubahan nama/role/NIP/unit kerja dilakukan oleh Admin melalui menu Pengguna.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "notifikasi" && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold"><BellRing className="h-4 w-4 text-primary" /> Notifikasi Push Perangkat</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">Aktifkan notifikasi agar disposisi/tindak lanjut penting langsung masuk ke perangkat.</p>
              </div>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${permissionClass}`}>{permissionLabel}</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Dukungan Browser</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{supported ? "Didukung" : "Tidak didukung"}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Izin Notifikasi</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{permissionLabel}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Mode</p>
                <p className="mt-1 text-sm font-semibold text-foreground">Web Push / FCM</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleActivate} disabled={!supported || busy !== null} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                <BellRing className="h-4 w-4" /> {busy === "activate" ? "Mengaktifkan..." : "Aktifkan Notifikasi"}
              </Button>
              <Button variant="outline" onClick={handleTest} disabled={!supported || busy !== null} className="gap-2">
                <Send className="h-4 w-4" /> {busy === "test" ? "Mengirim..." : "Tes Notifikasi"}
              </Button>
              <Button variant="outline" onClick={handleDeactivate} disabled={!supported || busy !== null} className="gap-2">
                <BellOff className="h-4 w-4" /> {busy === "deactivate" ? "Memproses..." : "Nonaktifkan Perangkat Ini"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "tentang" && (
        <div className="space-y-5">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold"><Building2 className="h-4 w-4 text-primary" /> Informasi Aplikasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Nama Aplikasi", value: `${APP_NAME} – ${APP_FULL_NAME}` },
                { label: "Instansi", value: APP_ORG },
                { label: "Unit Kerja", value: APP_UNIT },
                { label: "Alamat", value: APP_ADDRESS },
                { label: "Dasar SOP", value: "SOP No. 065/01/SOP-DAPUK/405.30.08/2026" },
                { label: "Mode Data", value: isFirebaseConfigured ? "Firebase Production" : "Belum Terkonfigurasi" },
                { label: "Versi Aplikasi", value: "v1.0.0" },
              ].map((r) => (
                <div key={r.label} className="flex items-start justify-between gap-4 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                  <span className="text-sm text-muted-foreground">{r.label}</span>
                  <span className="text-right text-sm font-semibold text-foreground">{r.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold"><Info className="h-4 w-4 text-primary" /> Tentang & Panduan Singkat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p><span className="font-semibold text-foreground">DAPuK (Dashboard Pantau Kinerja)</span> adalah aplikasi monitoring tindak lanjut disposisi Kecamatan Sampung, Kabupaten Ponorogo.</p>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-border/60 p-3">
                  <p className="font-medium text-foreground">Pimpinan</p>
                  <p className="mt-1 text-xs">Membuat disposisi, memilih PIC, dan melihat overview/statistik keseluruhan. Disposisi otomatis masuk ke alur Admin.</p>
                </div>
                <div className="rounded-xl border border-border/60 p-3">
                  <p className="font-medium text-foreground">Admin</p>
                  <p className="mt-1 text-xs">Input/verifikasi disposisi pimpinan, pilih PIC, isi arahan, set tenggat waktu, dan melihat overview/statistik keseluruhan.</p>
                </div>
                <div className="rounded-xl border border-border/60 p-3">
                  <p className="font-medium text-foreground">PIC</p>
                  <p className="mt-1 text-xs">Ubah status tindak lanjut, isi progress (%), isi kendala (jika ada), unggah bukti/laporan untuk menyelesaikan, dan melihat statistik milik sendiri.</p>
                </div>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="font-medium text-foreground">Statistik yang dipantau</p>
                <p className="mt-1 text-xs">Jumlah disposisi, Tertindaklanjuti, Tidak tertindaklanjuti, TL Tepat Waktu, TL Melebihi Waktu (berlaku keseluruhan dan per PIC).</p>
              </div>
              <div className="rounded-xl border border-border/60 p-3">
                <p className="font-medium text-foreground">Pengembang</p>
                <p className="mt-1 text-xs">Ahmad Basith, S.Tr.I.P</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
