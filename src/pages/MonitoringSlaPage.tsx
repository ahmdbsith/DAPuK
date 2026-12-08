import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Clock, CheckCircle2, XCircle, Siren, CalendarClock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES } from "@/constants";
import { formatDateTime, formatCountdown } from "@/lib/utils/format";
import type { DisposisiStatus } from "@/types";

type SlaFilter = "ALL" | "OVERDUE" | "DUE_TODAY" | "DUE_SOON" | "ONTRACK" | "DONE";

function getSlaBucket(tenggatWaktu: string, status: DisposisiStatus): SlaFilter {
  if (status === "SELESAI_TEPAT" || status === "SELESAI_TERLAMBAT") return "DONE";
  const now = new Date();
  const due = new Date(tenggatWaktu);
  const ms = due.getTime() - now.getTime();
  const sameDay = now.getFullYear() === due.getFullYear() && now.getMonth() === due.getMonth() && now.getDate() === due.getDate();
  if (ms < 0 || status === "BELUM_SELESAI") return "OVERDUE";
  if (sameDay) return "DUE_TODAY";
  if (ms <= 24 * 60 * 60 * 1000) return "DUE_SOON";
  return "ONTRACK";
}

function bucketLabel(bucket: SlaFilter) {
  switch (bucket) {
    case "OVERDUE": return "Lewat Tenggat";
    case "DUE_TODAY": return "Jatuh Tempo Hari Ini";
    case "DUE_SOON": return "Segera (<= 24 jam)";
    case "ONTRACK": return "Masih Aman";
    case "DONE": return "Selesai";
    default: return "Semua";
  }
}

function bucketClass(bucket: SlaFilter) {
  switch (bucket) {
    case "OVERDUE": return "border-red-200 bg-red-100 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300";
    case "DUE_TODAY": return "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300";
    case "DUE_SOON": return "border-orange-200 bg-orange-100 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300";
    case "ONTRACK": return "border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
    case "DONE": return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
    default: return "bg-muted text-muted-foreground border-border";
  }
}

export function MonitoringSlaPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { visibleDisposisi } = useDapuk();
  const [filter, setFilter] = useState<SlaFilter>("ALL");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return visibleDisposisi
      .map((d) => ({ d, bucket: getSlaBucket(d.tenggatWaktu, d.status), cd: formatCountdown(d.tenggatWaktu) }))
      .filter(({ d, bucket }) => {
        if (filter !== "ALL" && bucket !== filter) return false;
        if (query) {
          const hay = `${d.nomorAgenda} ${d.perihal} ${d.asalSurat} ${d.picNama}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.d.tenggatWaktu).getTime() - new Date(b.d.tenggatWaktu).getTime());
  }, [visibleDisposisi, filter, q]);

  const counts = useMemo(() => {
    const all = visibleDisposisi.map((d) => getSlaBucket(d.tenggatWaktu, d.status));
    return {
      total: visibleDisposisi.length,
      overdue: all.filter((x) => x === "OVERDUE").length,
      today: all.filter((x) => x === "DUE_TODAY").length,
      soon: all.filter((x) => x === "DUE_SOON").length,
      ontrack: all.filter((x) => x === "ONTRACK").length,
      done: all.filter((x) => x === "DONE").length,
    };
  }, [visibleDisposisi]);

  const isPic = profile?.role === "PIC";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Monitoring"
        title="Monitoring SLA & Tenggat"
        description={isPic ? "Pantau tenggat disposisi Anda agar tidak melewati batas waktu." : "Pantau tenggat disposisi seluruh PIC untuk mencegah keterlambatan."}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Lewat Tenggat" value={counts.overdue} icon={Siren} tone="red" />
        <StatCard label="Hari Ini" value={counts.today} icon={CalendarClock} tone="amber" />
        <StatCard label="<= 24 Jam" value={counts.soon} icon={AlertTriangle} tone="orange" />
        <StatCard label="Aman" value={counts.ontrack} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Selesai" value={counts.done} icon={Clock} tone="slate" />
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle className="text-sm font-semibold">Daftar Monitoring Tenggat</CardTitle>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari agenda/perihal/PIC..." className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30" />
              <Select value={filter} onChange={(v) => setFilter(v as SlaFilter)} aria-label="Filter SLA" options={[
                { value: "ALL", label: "Semua" },
                { value: "OVERDUE", label: "Lewat tenggat" },
                { value: "DUE_TODAY", label: "Jatuh tempo hari ini" },
                { value: "DUE_SOON", label: "Segera (<= 24 jam)" },
                { value: "ONTRACK", label: "Masih aman" },
                { value: "DONE", label: "Selesai" },
              ]} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={CheckCircle2} title="Tidak ada data sesuai filter" description="Semua disposisi pada filter ini aman atau belum ada data." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                    <th className="px-4 py-3">Agenda / Perihal</th>
                    <th className="px-4 py-3">PIC</th>
                    <th className="px-4 py-3">Tenggat</th>
                    <th className="px-4 py-3">Sisa Waktu</th>
                    <th className="px-4 py-3">SLA</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ d, bucket, cd }, index) => (
                    <tr key={d.id} className="border-b border-border/40 align-top hover:bg-muted/20">
                      <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{d.nomorAgenda}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{d.perihal}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{d.picNama || "-"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(d.tenggatWaktu)}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium">{cd.text}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${bucketClass(bucket)}`}>{bucketLabel(bucket)}</span></td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                          {STATUS_LABELS[d.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)}>Buka</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
