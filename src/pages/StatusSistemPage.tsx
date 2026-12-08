import { Database, ShieldCheck, Wifi, Server, Cloud } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { PushDiagnosticsCard } from "@/components/diagnostics/PushDiagnosticsCard";
import { Card, CardContent } from "@/components/ui/card";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { useDapuk } from "@/context/DapukContext";

export function StatusSistemPage() {
  const { users, disposisi, activities } = useDapuk();

  const checks = [
    { label: "Firebase Config", ok: isFirebaseConfigured, desc: isFirebaseConfigured ? "Konfigurasi Firebase client aktif" : "Firebase belum dikonfigurasi" },
    { label: "Service Worker", ok: typeof navigator !== "undefined" && "serviceWorker" in navigator, desc: "Diperlukan untuk cache offline dan push notification" },
    { label: "Konteks Aman (HTTPS/localhost)", ok: typeof window !== "undefined" && window.isSecureContext, desc: "Push notification membutuhkan secure context" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Sistem" title="Status Sistem" description="Ringkasan kesiapan sistem DAPuK untuk operasional produksi." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pengguna" value={users.length} icon={ShieldCheck} tone="slate" subtitle="akun terdaftar" />
        <StatCard label="Disposisi" value={disposisi.length} icon={Database} tone="sky" subtitle="total data" />
        <StatCard label="Aktivitas" value={activities.length} icon={Server} tone="amber" subtitle="log tercatat" />
        <StatCard label="Koneksi" value={typeof navigator !== "undefined" && navigator.onLine ? "Online" : "Offline"} icon={Wifi} tone={typeof navigator !== "undefined" && navigator.onLine ? "emerald" : "red"} subtitle="status browser" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Pemeriksaan Kesiapan" description="Cek dasar lingkungan aplikasi.">
          <div className="space-y-3">
            {checks.map((c) => (
              <div key={c.label} className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-background p-4">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 h-2.5 w-2.5 rounded-full ${c.ok ? "bg-emerald-500" : "bg-amber-500"}`} />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{c.label}</p>
                    <p className="text-xs text-muted-foreground">{c.desc}</p>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${c.ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>{c.ok ? "SIAP" : "PERLU CEK"}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <PushDiagnosticsCard />
      </div>

      <Card className="border-sky-200 bg-sky-50/40 dark:border-sky-900/50 dark:bg-sky-950/20">
        <CardContent className="p-4 text-sm text-sky-900 dark:text-sky-200">
          <p className="flex items-center gap-2 font-semibold"><Cloud className="h-4 w-4" /> Catatan produksi</p>
          <p className="mt-1 text-sky-800 dark:text-sky-300">Pastikan VAPID, Firebase Admin service account, Firestore Rules, dan konfigurasi Cloudinary sudah siap di environment production. Izin notifikasi diminta otomatis setelah login; gunakan tombol Tes Push untuk memverifikasi perangkat.</p>
        </CardContent>
      </Card>
    </div>
  );
}
