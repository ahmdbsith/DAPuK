import { useMemo, useState } from "react";
import { Download, Printer, CalendarRange } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { computeStats } from "@/context/DapukContext";
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from "@/constants";

function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(escape).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function LaporanBulananPage() {
  const { profile } = useAuth();
  const { visibleDisposisi, disposisi } = useDapuk();
  const isPic = profile?.role === "PIC";
  const source = isPic ? visibleDisposisi : disposisi;
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    source.forEach((d) => { const dt = new Date(d.tanggalDisposisi || d.createdAt); if (!Number.isNaN(dt.getTime())) set.add(`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}`); });
    set.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
    return Array.from(set).sort().reverse().map((v) => ({ value: v, label: monthLabel(v) }));
  }, [source]);

  const rows = useMemo(() => {
    return source.filter((d) => {
      const dt = new Date(d.tanggalDisposisi || d.createdAt);
      if (Number.isNaN(dt.getTime())) return false;
      const ym = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}`;
      return ym === month;
    }).sort((a,b)=> new Date(a.tanggalDisposisi).getTime() - new Date(b.tanggalDisposisi).getTime());
  }, [source, month]);

  const stats = useMemo(() => computeStats(rows), [rows]);

  const exportCsv = () => {
    const header = ["No", "Nomor Agenda", "Tanggal Disposisi", "Perihal", "PIC", "Tenggat", "Status", "Progress"];
    const body = rows.map((d, i) => [i+1, d.nomorAgenda, d.tanggalDisposisi, d.perihal, d.picNama, d.tenggatWaktu, STATUS_LABELS[d.status], `${d.progress}%`]);
    downloadCsv(`laporan-bulanan-${month}.csv`, [header, ...body]);
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Laporan Bulanan" description={`Rekap disposisi bulan ${monthLabel(month)}.`} actions={<>
        <Button variant="outline" onClick={exportCsv} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button>
        <Button variant="outline" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" /> Cetak</Button>
      </>} />

      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="max-w-xs">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2"><CalendarRange className="h-3.5 w-3.5" /> Bulan</label>
            <Select value={month} onChange={setMonth} options={monthOptions} aria-label="Pilih bulan" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Jumlah Disposisi" value={stats.total} tone="slate" />
        <StatCard label="Tertindak Lanjuti" value={stats.tertindakLanjuti} tone="emerald" />
        <StatCard label="Tidak Tertindak Lanjuti" value={stats.tidakTertindakLanjuti} tone="amber" />
        <StatCard label="TL Tepat Waktu" value={stats.tepatWaktu} tone="emerald" />
        <StatCard label="TL Melebihi Waktu" value={stats.melebihiWaktu} tone="red" />
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Daftar Disposisi Bulan Ini</CardTitle></CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? <div className="p-6"><EmptyState title="Tidak ada data bulan ini" description="Pilih bulan lain atau buat disposisi baru." /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">No</th><th className="px-4 py-3">Agenda</th><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Perihal</th><th className="px-4 py-3">PIC</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Progress</th>
                </tr></thead>
                <tbody>
                  {rows.map((d, i) => (
                    <tr key={d.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-4 py-3">{i+1}</td>
                      <td className="px-4 py-3 font-semibold">{d.nomorAgenda}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(d.tanggalDisposisi).toLocaleDateString("id-ID")}</td>
                      <td className="px-4 py-3 text-muted-foreground">{d.perihal}</td>
                      <td className="px-4 py-3 text-muted-foreground">{d.picNama}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>{STATUS_LABELS[d.status]}</span></td>
                      <td className="px-4 py-3">{d.progress}%</td>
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
