import { useMemo, useState } from "react";
import { Search, History } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { ROLE_LABELS } from "@/constants";
import { formatDateTime, formatRelative } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const ACTION_LABELS: Record<string, string> = {
  CREATE: "Buat Disposisi",
  VERIFY: "Verifikasi/Assign",
  READ: "Dibaca",
  STATUS: "Ubah Status",
  PROGRESS: "Update Progress",
  COMPLETE: "Selesai/Upload Bukti",
};

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-sky-100 text-sky-800",
  VERIFY: "bg-indigo-100 text-indigo-800",
  READ: "bg-blue-100 text-blue-800",
  STATUS: "bg-amber-100 text-amber-800",
  PROGRESS: "bg-violet-100 text-violet-800",
  COMPLETE: "bg-emerald-100 text-emerald-800",
};

export function AuditTrailPage() {
  const { profile } = useAuth();
  const { activities, visibleDisposisi } = useDapuk();
  const role = profile?.role ?? "PIC";
  const [q, setQ] = useState("");

  const visible = useMemo(() => {
    const base = role === "PIC"
      ? activities.filter((a) => a.userId === profile?.id || visibleDisposisi.some((d) => d.id === a.disposisiId))
      : activities;
    const term = q.trim().toLowerCase();
    if (!term) return base;
    return base.filter((a) => `${a.userName} ${a.description} ${a.action}`.toLowerCase().includes(term));
  }, [activities, role, profile?.id, visibleDisposisi, q]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Riwayat Aktivitas</h1>
        <p className="mt-1 text-sm text-muted-foreground">Jejak aktivitas pengelolaan disposisi pada sistem DAPuK.</p>
      </div>

      <Card className="border-border/60">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="text-sm font-semibold">{visible.length} aktivitas</CardTitle>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari aktivitas..." className="pl-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {visible.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <History className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="font-semibold text-foreground">Belum ada aktivitas</p>
              <p className="mt-1 text-sm text-muted-foreground">Aktivitas akan muncul saat pengguna melakukan tindakan pada disposisi.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {visible.map((a) => (
                <div key={a.id} className="flex gap-4 px-4 py-4 sm:px-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-xs font-bold text-white">
                    {a.userName.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{a.userName}</p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{ROLE_LABELS[a.userRole]}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${ACTION_COLORS[a.action] || "bg-slate-100 text-slate-700"}`}>
                        {ACTION_LABELS[a.action] || a.action}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(a.timestamp)} • {formatRelative(a.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
