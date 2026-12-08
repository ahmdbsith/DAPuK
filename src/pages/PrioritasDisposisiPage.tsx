import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flame, Clock, ArrowRight } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES } from "@/constants";
import { formatDateTime, formatCountdown } from "@/lib/utils/format";

function priorityScore(d: { status: string; tenggatWaktu: string; sifat: string }) {
  let score = 0;
  const due = new Date(d.tenggatWaktu).getTime();
  const now = Date.now();
  const hoursLeft = (due - now) / 36e5;
  if (d.status === "BELUM_SELESAI") score += 100;
  if (hoursLeft < 0) score += 80;
  else if (hoursLeft <= 24) score += 60;
  else if (hoursLeft <= 72) score += 40;
  else score += 10;
  if (d.sifat === "Sangat Segera") score += 30;
  else if (d.sifat === "Segera") score += 20;
  else if (d.sifat === "Rahasia") score += 10;
  if (d.status === "BELUM_DIBACA") score += 15;
  if (d.status === "DIBACA") score += 10;
  if (d.status === "PROSES") score += 5;
  return score;
}

export function PrioritasDisposisiPage() {
  const navigate = useNavigate();
  const { visibleDisposisi } = useDapuk();
  const [limit, setLimit] = useState("20");

  const active = useMemo(() => visibleDisposisi.filter((d) => !["SELESAI_TEPAT", "SELESAI_TERLAMBAT"].includes(d.status)), [visibleDisposisi]);
  const ranked = useMemo(() => {
    return [...active].map((d) => ({ d, score: priorityScore(d), cd: formatCountdown(d.tenggatWaktu) }))
      .sort((a, b) => b.score - a.score || new Date(a.d.tenggatWaktu).getTime() - new Date(b.d.tenggatWaktu).getTime())
      .slice(0, Number(limit));
  }, [active, limit]);

  const critical = ranked.filter((r) => r.score >= 100).length;
  const high = ranked.filter((r) => r.score >= 60 && r.score < 100).length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Monitoring" title="Prioritas Disposisi" description="Urutan disposisi aktif berdasarkan urgensi tenggat, status, dan sifat surat." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Disposisi Aktif" value={active.length} icon={Clock} tone="slate" />
        <StatCard label="Prioritas Kritis" value={critical} icon={Flame} tone="red" />
        <StatCard label="Prioritas Tinggi" value={high} icon={Flame} tone="amber" />
      </div>
      <SectionCard title="Daftar Prioritas" description="Semakin atas, semakin perlu ditindaklanjuti segera." actions={
        <div className="w-40"><Select value={limit} onChange={setLimit} options={[{ value: "10", label: "Top 10" }, { value: "20", label: "Top 20" }, { value: "50", label: "Top 50" }]} /></div>
      }>
        {ranked.length === 0 ? <EmptyState icon={Flame} title="Tidak ada disposisi aktif" description="Semua disposisi sudah selesai atau belum ada data." /> : (
          <div className="space-y-3">
            {ranked.map(({ d, score, cd }, idx) => (
              <div key={d.id} className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${score >= 100 ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" : score >= 60 ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>{idx + 1}</div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{d.nomorAgenda}</p>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />{STATUS_LABELS[d.status]}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">{d.sifat}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{d.perihal}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">PIC: {d.picNama || "-"} • Tenggat: {formatDateTime(d.tenggatWaktu)} • {cd.text}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)} className="gap-1">Buka <ArrowRight className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
