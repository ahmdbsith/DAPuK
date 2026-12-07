import { useEffect, useState } from "react";
import { Database, Bell, Cloud, ShieldCheck, Wifi, Server } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getPushPermissionState, isPushSupported, testPush } from "@/lib/push";
import { useDapuk } from "@/context/DapukContext";
import { toast } from "@/hooks/useToast";

export function StatusSistemPage() {
  const { users, disposisi, activities } = useDapuk();
  const [permission, setPermission] = useState<string>("memuat...");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    getPushPermissionState().then(setPermission).catch(() => setPermission("unknown"));
  }, []);

  const checks = [
    { label: "Firebase Config", ok: isFirebaseConfigured, desc: isFirebaseConfigured ? "Konfigurasi Firebase client aktif" : "Firebase belum dikonfigurasi" },
    { label: "Push Support Browser", ok: isPushSupported(), desc: isPushSupported() ? "Browser mendukung service worker + push" : "Browser tidak mendukung push" },
    { label: "Izin Notifikasi", ok: permission === "granted", desc: `Status izin: ${permission}` },
  ];

  const handleTest = async () => {
    setTesting(true);
    try {
      await testPush();
      toast({ title: "Tes push dikirim", description: "Cek perangkat Anda.", variant: "success" });
    } catch (e) {
      toast({ title: "Tes gagal", description: e instanceof Error ? e.message : "Gagal mengirim tes.", variant: "destructive" });
    } finally { setTesting(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Sistem" title="Status Sistem" description="Ringkasan kesiapan sistem DAPuK untuk operasional produksi." actions={<Button variant="outline" onClick={handleTest} disabled={testing} className="gap-2"><Bell className="h-4 w-4" />{testing ? "Mengirim..." : "Tes Push"}</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pengguna" value={users.length} icon={ShieldCheck} tone="slate" subtitle="akun terdaftar" />
        <StatCard label="Disposisi" value={disposisi.length} icon={Database} tone="sky" subtitle="total data" />
        <StatCard label="Aktivitas" value={activities.length} icon={Server} tone="amber" subtitle="log tercatat" />
        <StatCard label="Koneksi" value={typeof navigator !== "undefined" && navigator.onLine ? "Online" : "Offline"} icon={Wifi} tone={typeof navigator !== "undefined" && navigator.onLine ? "emerald" : "red"} subtitle="status browser" />
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Pemeriksaan Kesiapan</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-background p-4">
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 h-2.5 w-2.5 rounded-full ${c.ok ? "bg-emerald-500" : "bg-amber-500"}`} />
                <div>
                  <p className="text-sm font-semibold text-foreground">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.desc}</p>
                </div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${c.ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{c.ok ? "SIAP" : "PERLU CEK"}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-sky-200 bg-sky-50/40">
        <CardContent className="p-4 text-sm text-sky-900">
          <p className="font-semibold flex items-center gap-2"><Cloud className="h-4 w-4" /> Catatan produksi</p>
          <p className="mt-1 text-sky-800">Pastikan VAPID, Firebase Admin service account, Firestore Rules, dan Storage Rules sudah terpasang di environment production. Gunakan tombol Tes Push setelah aktivasi notifikasi di Pengaturan.</p>
        </CardContent>
      </Card>
    </div>
  );
}
