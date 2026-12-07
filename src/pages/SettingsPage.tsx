import { useEffect, useState } from "react";
import { Building2, User, Info, BellRing, BellOff, Send, ShieldCheck, Smartphone } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT, APP_ADDRESS, ROLE_LABELS } from "@/constants";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/useToast";
import { activatePush, deactivatePush, getPushPermissionState, isPushSupported, testPush } from "@/lib/push";

export function SettingsPage() {
  const { profile } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState<"activate" | "deactivate" | "test" | null>(null);
  const supported = isPushSupported();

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

  const permissionLabel = permission === "granted" ? "Diizinkan" : permission === "denied" ? "Diblokir" : permission === "unsupported" ? "Tidak didukung" : "Belum diizinkan";
  const permissionClass = permission === "granted" ? "bg-emerald-100 text-emerald-800" : permission === "denied" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Sistem</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Pengaturan</h1>
        <p className="mt-1 text-sm text-muted-foreground">Informasi akun, aplikasi, dan notifikasi perangkat DAPuK.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold"><User className="h-4 w-4 text-primary" /> Profil Akun Aktif</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Nama", value: profile?.displayName ?? "-" },
              { label: "Username", value: profile?.username ?? "-" },
              { label: "Jabatan", value: profile?.jabatan ?? "-" },
              { label: "Unit Kerja", value: profile?.unitKerja ?? "-" },
              { label: "Peran", value: profile ? ROLE_LABELS[profile.role] : "-" },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-4 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                <span className="text-sm text-muted-foreground">{r.label}</span>
                <span className="text-right text-sm font-semibold">{r.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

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
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold"><BellRing className="h-4 w-4 text-primary" /> Notifikasi Push Perangkat</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Aktifkan notifikasi agar disposisi/tindak lanjut penting langsung masuk ke perangkat (mobile/desktop).</p>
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

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
            <p className="font-semibold flex items-center gap-2"><Smartphone className="h-4 w-4" /> Tips agar notifikasi maksimal</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-sky-800">
              <li>Izinkan notifikasi browser untuk situs DAPuK.</li>
              <li>Di Android, izinkan notifikasi untuk Chrome/PWA DAPuK.</li>
              <li>Jangan aktifkan mode hemat baterai ekstrem untuk browser/PWA.</li>
              <li>Gunakan tombol "Tes Notifikasi" setelah aktivasi.</li>
            </ul>
          </div>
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
        </CardContent>
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/30 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Data operasional disimpan di Firebase. Notifikasi in-app tersimpan di Firestore; notifikasi push dikirim ke perangkat yang telah berlangganan (subscription) dan memiliki izin notifikasi.</p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-sm text-emerald-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Untuk produksi: pastikan <code className="rounded bg-emerald-100 px-1">VITE_VAPID_PUBLIC_KEY</code>, <code className="rounded bg-emerald-100 px-1">VAPID_PUBLIC_KEY</code>, <code className="rounded bg-emerald-100 px-1">VAPID_PRIVATE_KEY</code>, dan <code className="rounded bg-emerald-100 px-1">FIREBASE_SERVICE_ACCOUNT</code> terpasang di environment server.</p>
      </div>
    </div>
  );
}
