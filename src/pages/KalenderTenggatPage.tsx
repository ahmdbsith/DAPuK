import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionCard } from "@/components/shared/SectionCard";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/constants";
import type { Disposisi } from "@/types";

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
function sameDay(a: Date, b: Date) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function ymd(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function KalenderTenggatPage() {
  const navigate = useNavigate();
  const { visibleDisposisi } = useDapuk();
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<Date>(() => new Date());

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const monthLabel = cursor.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  const days = useMemo(() => {
    const firstDow = monthStart.getDay(); // 0=Sun
    const total = monthEnd.getDate();
    const cells: Array<{ date: Date; inMonth: boolean }> = [];
    // prev month padding
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = new Date(monthStart);
      d.setDate(d.getDate() - (i + 1));
      cells.push({ date: d, inMonth: false });
    }
    for (let day = 1; day <= total; day++) {
      cells.push({ date: new Date(cursor.getFullYear(), cursor.getMonth(), day), inMonth: true });
    }
    // next month padding to fill 6 rows
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date;
      const d = new Date(last);
      d.setDate(d.getDate() + 1);
      cells.push({ date: d, inMonth: false });
    }
    return cells;
  }, [cursor, monthStart, monthEnd]);

  const byDay = useMemo(() => {
    const map = new Map<string, Disposisi[]>();
    for (const d of visibleDisposisi) {
      if (!d.tenggatWaktu) continue;
      const dt = new Date(d.tenggatWaktu);
      if (Number.isNaN(dt.getTime())) continue;
      const key = ymd(dt);
      const arr = map.get(key) || [];
      arr.push(d);
      map.set(key, arr);
    }
    for (const [k, arr] of map) arr.sort((a, b) => new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime());
    return map;
  }, [visibleDisposisi]);

  const selectedKey = ymd(selected);
  const selectedItems = byDay.get(selectedKey) || [];

  const monthItems = useMemo(() => {
    const out: Disposisi[] = [];
    for (const [k, arr] of byDay) {
      const [y, m] = k.split("-").map(Number);
      if (y === cursor.getFullYear() && m === cursor.getMonth() + 1) out.push(...arr);
    }
    return out.sort((a, b) => new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime());
  }, [byDay, cursor]);

  const overdueInMonth = monthItems.filter((d) => (d.status === "BELUM_SELESAI" || (new Date(d.tenggatWaktu).getTime() < Date.now() && d.status !== "SELESAI_TEPAT" && d.status !== "SELESAI_TERLAMBAT"))).length;
  const doneInMonth = monthItems.filter((d) => d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT").length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Monitoring" title="Kalender Tenggat" description="Lihat sebaran tenggat disposisi dalam tampilan kalender bulanan." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tenggat Bulan Ini" value={monthItems.length} icon={CalendarDays} tone="slate" subtitle={monthLabel} />
        <StatCard label="Selesai" value={doneInMonth} icon={CalendarDays} tone="emerald" subtitle="pada bulan ini" />
        <StatCard label="Belum/Terlambat" value={Math.max(0, monthItems.length - doneInMonth)} icon={CalendarDays} tone="amber" subtitle="perlu perhatian" />
        <StatCard label="Lewat Tenggat" value={overdueInMonth} icon={CalendarDays} tone="red" subtitle="indikasi terlambat" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard
          title={monthLabel}
          description="Klik tanggal untuk melihat disposisi jatuh tempo."
          actions={<div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="sm" onClick={() => { const now = new Date(); setCursor(now); setSelected(now); }}>Hari ini</Button><Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button></div>}
          className="xl:col-span-2"
        >
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground">
            {DAY_NAMES.map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map(({ date, inMonth }) => {
              const key = ymd(date);
              const items = byDay.get(key) || [];
              const isSelected = sameDay(date, selected);
              const isToday = sameDay(date, new Date());
              const hasOverdue = items.some((d) => d.status === "BELUM_SELESAI");
              return (
                <button
                  key={key + String(inMonth)}
                  type="button"
                  onClick={() => setSelected(date)}
                  className={`min-h-[84px] rounded-xl border p-2 text-left transition-colors ${isSelected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border/50 bg-background hover:bg-muted/30"} ${!inMonth ? "opacity-45" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${isToday ? "bg-[#0f2a4a] text-white" : "text-foreground"}`}>{date.getDate()}</span>
                    {items.length > 0 && <span className={`h-2 w-2 rounded-full ${hasOverdue ? "bg-red-500" : "bg-amber-500"}`} />}
                  </div>
                  <div className="mt-2 space-y-1">
                    {items.slice(0, 2).map((d) => (
                      <div key={d.id} className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${d.status === "SELESAI_TEPAT" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : d.status === "SELESAI_TERLAMBAT" || d.status === "BELUM_SELESAI" ? "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>
                        {d.nomorAgenda}
                      </div>
                    ))}
                    {items.length > 2 && <div className="text-[10px] text-muted-foreground">+{items.length - 2} lagi</div>}
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title={`Tenggat ${selected.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`} description="Disposisi yang jatuh tempo pada tanggal ini.">
          {selectedItems.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Tidak ada tenggat" description="Tidak ada disposisi jatuh tempo pada tanggal ini." />
          ) : (
            <div className="space-y-3">
              {selectedItems.map((d) => (
                <button key={d.id} type="button" onClick={() => navigate(`/disposisi/${d.id}`)} className="w-full rounded-xl border border-border/60 bg-background p-3 text-left hover:bg-muted/20">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{d.nomorAgenda}</p>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>{STATUS_LABELS[d.status]}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{d.perihal}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">PIC: {d.picNama || "-"}</p>
                </button>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-4 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Legenda:</span> hijau = selesai tepat waktu, merah = terlambat/belum selesai, kuning = proses/dibaca/belum dibaca.
        </CardContent>
      </Card>
    </div>
  );
}
