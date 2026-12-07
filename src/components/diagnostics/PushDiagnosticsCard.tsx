import { useEffect, useState } from "react";
import { Bell, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/shared/SectionCard";
import { InfoRow } from "@/components/shared/InfoRow";
import { getPushPermissionState, isPushSupported, testPush, activatePush, deactivatePush } from "@/lib/push";
import { toast } from "@/hooks/useToast";

export function PushDiagnosticsCard() {
  const [permission, setPermission] = useState<string>("memuat...");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const supported = isPushSupported();

  const refresh = async () => {
    setLoading(true);
    try { setPermission(await getPushPermissionState()); }
    finally { setLoading(false); }
  };

  useEffect(() => { refresh(); }, []);

  const run = async (label: string, fn: () => Promise<unknown>, success: string) => {
    setBusy(label);
    try {
      await fn();
      toast({ title: "Berhasil", description: success, variant: "success" });
      await refresh();
    } catch (e) {
      toast({ title: "Gagal", description: e instanceof Error ? e.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally { setBusy(null); }
  };

  return (
    <SectionCard
      title="Diagnostik Notifikasi Push"
      description="Status izin dan kontrol push notifikasi perangkat ini."
      actions={<Button variant="outline" size="sm" onClick={refresh} disabled={loading} className="gap-2"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh</Button>}
    >
      <div className="space-y-1">
        <InfoRow label="Dukungan Browser" value={supported ? "Didukung" : "Tidak didukung"} />
        <InfoRow label="Izin Notifikasi" value={permission} />
        <InfoRow label="Mode" value={typeof window !== "undefined" && window.isSecureContext ? "Secure context (OK)" : "Bukan secure context"} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => run("activate", activatePush, "Notifikasi push diaktifkan.")} disabled={!supported || busy !== null} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]"><Bell className="h-4 w-4" />{busy === "activate" ? "Memproses..." : "Aktifkan"}</Button>
        <Button size="sm" variant="outline" onClick={() => run("test", testPush, "Tes push dikirim. Cek perangkat Anda.")} disabled={!supported || busy !== null} className="gap-2"><Send className="h-4 w-4" />{busy === "test" ? "Mengirim..." : "Tes Push"}</Button>
        <Button size="sm" variant="ghost" onClick={() => run("deactivate", deactivatePush, "Notifikasi push dinonaktifkan pada perangkat ini.")} disabled={!supported || busy !== null}>{busy === "deactivate" ? "Memproses..." : "Nonaktifkan"}</Button>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Catatan: push nyata membutuhkan VAPID server, service account, dan subscription perangkat tersimpan.</p>
    </SectionCard>
  );
}
