import { useEffect, useMemo, useState } from "react";
import { Bell, BellRing, CheckCheck, Trash2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { PushDiagnosticsCard } from "@/components/diagnostics/PushDiagnosticsCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils/format";
import { subscribeNotifications, markAllNotificationsRead, markNotificationRead, deleteNotification, type DapukNotification } from "@/services/notifications";
import { toast } from "@/hooks/useToast";

export function PusatNotifikasiPage() {
  const { profile } = useAuth();
  const { users, disposisi } = useDapuk();
  const [items, setItems] = useState<DapukNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    setLoading(true);
    const unsub = subscribeNotifications(profile.id, (data) => {
      setItems(data);
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [profile?.id]);

  const unread = items.filter((n) => !n.readAt).length;
  const readCount = items.length - unread;
  const today = new Date().toDateString();
  const todayCount = items.filter((n) => new Date(String(n.createdAt || "")).toDateString() === today).length;

  const recent = useMemo(() => items.slice(0, 8), [items]);

  const handleReadAll = async () => {
    if (!profile) return;
    try {
      const unreadIds = items.filter((n) => !n.readAt).map((n) => n.id);
      await markAllNotificationsRead(unreadIds);
      toast({ title: "Notifikasi ditandai dibaca", description: "Semua notifikasi sudah ditandai dibaca.", variant: "success" });
    } catch (e) {
      toast({ title: "Gagal", description: e instanceof Error ? e.message : "Terjadi kesalahan.", variant: "destructive" });
    }
  };

  const handleReadOne = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => n.id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n));
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id);
      setItems((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      toast({ title: "Gagal menghapus", description: e instanceof Error ? e.message : "Terjadi kesalahan.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Notifikasi"
        title="Pusat Notifikasi"
        description="Pantau notifikasi in-app dan kesiapan push perangkat Anda."
        actions={<Button variant="outline" onClick={handleReadAll} className="gap-2"><CheckCheck className="h-4 w-4" /> Tandai semua dibaca</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Notifikasi" value={items.length} icon={Bell} tone="slate" />
        <StatCard label="Belum Dibaca" value={unread} icon={BellRing} tone={unread > 0 ? "amber" : "emerald"} />
        <StatCard label="Sudah Dibaca" value={readCount} icon={CheckCheck} tone="emerald" />
        <StatCard label="Hari Ini" value={todayCount} icon={AlertTriangle} tone="sky" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Notifikasi Terbaru" description="Daftar notifikasi terbaru untuk akun Anda.">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Memuat notifikasi...</div>
          ) : recent.length === 0 ? (
            <EmptyState icon={Bell} title="Belum ada notifikasi" description="Notifikasi disposisi dan tindak lanjut akan tampil di sini." />
          ) : (
            <div className="divide-y divide-border/60">
              {recent.map((n) => (
                <div key={n.id} className={`flex items-start gap-3 py-3 ${!n.readAt ? "bg-amber-50/30 dark:bg-amber-950/10 -mx-2 px-2 rounded-lg" : ""}`}>
                  <div className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-slate-300" : "bg-amber-500"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.description}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(String(n.createdAt || ""))}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {!n.readAt && <Button variant="ghost" size="sm" onClick={() => handleReadOne(n.id)} className="text-xs">Baca</Button>}
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(n.id)} className="text-muted-foreground hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <PushDiagnosticsCard />
      </div>

      {(profile?.role === "ADMIN" || profile?.role === "PIMPINAN") && (
        <Card className="border-border/60">
          <CardContent className="p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Ringkasan operasional</p>
            <p className="mt-1">Total akun: {users.length}. Total disposisi: {disposisi.length}. Gunakan halaman Monitoring SLA/Kendala untuk tindak lanjut operasional.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
