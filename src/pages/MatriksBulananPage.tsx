import { useMemo, useState } from "react";
import { CalendarRange, Download } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionCard } from "@/components/shared/SectionCard";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { computeStats } from "@/context/DapukContext";
import { sortUsersByHierarchy } from "@/lib/utils/user";

function monthKey(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(escape).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function MatriksBulananPage() {
  const { profile } = useAuth();
  const { users, disposisi, visibleDisposisi } = useDapuk();
  const isPic = profile?.role === "PIC";
  const source = isPic ? visibleDisposisi : disposisi;
  const yearNow = String(new Date().getFullYear());
  const [year, setYear] = useState(yearNow);

  const years = useMemo(() => {
    const set = new Set<string>();
    source.forEach((d) => { const y = String(new Date(d.tanggalDisposisi || d.createdAt).getFullYear()); if (y && y !== "NaN") set.add(y); });
    set.add(yearNow);
    return Array.from(set).sort().reverse().map((y) => ({ value: y, label: y }));
  }, [source, yearNow]);

  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  }, [year]);

  const picUsers = useMemo(() => sortUsersByHierarchy(users.filter((u) => u.role === "PIC")), [users]);

  const matrix = useMemo(() => {
    return picUsers.map((u) => {
      const list = source.filter((d) => d.picId === u.id);
      const byMonth = months.map((m) => {
        const inMonth = list.filter((d) => monthKey(d.tanggalDisposisi || d.createdAt) === m);
        return { month: m, ...computeStats(inMonth) };
      });
      const yearTotal = computeStats(list.filter((d) => String(new Date(d.tanggalDisposisi || d.createdAt).getFullYear()) === year));
      return { u, byMonth, yearTotal };
    });
  }, [picUsers, source, months, year]);

  const totals = useMemo(() => computeStats(source.filter((d) => String(new Date(d.tanggalDisposisi || d.createdAt).getFullYear()) === year)), [source, year]);

  const exportCsv = () => {
    const header = ["PIC", ...months.map(monthLabel), "Total Tahun", "Selesai", "Terlambat/Belum"];
    const rows = matrix.map((r) => [r.u.nama, ...r.byMonth.map((m) => m.total), r.yearTotal.total, r.yearTotal.tertindakLanjuti, r.yearTotal.tidakTertindakLanjuti + (r.yearTotal.melebihiWaktu - r.byMonth.reduce((a,m)=>a+m.melebihiWaktu,0) < 0 ? 0 : 0)]);
    // simpler totals
    const rows2 = matrix.map((r) => [r.u.nama, ...r.byMonth.map((m) => m.total), r.yearTotal.total, r.yearTotal.tertindakLanjuti, r.yearTotal.melebihiWaktu]);
    downloadCsv(`matriks-bulanan-${year}.csv`, [header, ...rows2]);
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Matriks Bulanan per PIC" description={`Sebaran jumlah disposisi per PIC sepanjang tahun ${year}.`} actions={<Button variant="outline" onClick={exportCsv} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Tahun" value={totals.total} icon={CalendarRange} tone="slate" subtitle={`Tahun ${year}`} />
        <StatCard label="Tertindak Lanjuti" value={totals.tertindakLanjuti} icon={CalendarRange} tone="emerald" />
        <StatCard label="Tidak Tertindak Lanjuti" value={totals.tidakTertindakLanjuti} icon={CalendarRange} tone="amber" />
        <StatCard label="Melebihi Waktu" value={totals.melebihiWaktu} icon={CalendarRange} tone="red" />
      </div>

      <SectionCard title="Matriks Jumlah Disposisi" description="Baris = PIC, kolom = bulan (jumlah disposisi masuk/tenggat pada tahun dipilih).">
        <div className="mb-4 max-w-[180px]">
          <Select value={year} onChange={setYear} options={years} aria-label="Pilih tahun" />
        </div>
        {picUsers.length === 0 ? <EmptyState title="Belum ada PIC" description="Tambahkan akun PIC untuk melihat matriks." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="sticky left-0 z-10 w-12 bg-muted/50 px-3 py-3 text-center">No</th>
                  <th className="sticky left-12 z-[1] bg-muted/50 px-3 py-3">PIC</th>
                  {months.map((m) => <th key={m} className="px-2 py-3 text-center">{monthLabel(m)}</th>)}
                  <th className="px-3 py-3 text-center">Total</th>
                  <th className="px-3 py-3 text-center">Selesai</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((r, index) => (
                  <tr key={r.u.id} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="sticky left-0 z-[1] bg-background px-3 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                    <td className="sticky left-12 z-[1] bg-background px-3 py-3">
                      <p className="font-medium text-foreground">{r.u.nama}</p>
                      <p className="text-[11px] text-muted-foreground">{r.u.jabatan}</p>
                    </td>
                    {r.byMonth.map((m) => (
                      <td key={m.month} className="px-2 py-3 text-center">
                        <span className={`inline-flex min-w-7 items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${m.total === 0 ? "text-muted-foreground" : m.melebihiWaktu > 0 ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : m.tertindakLanjuti === m.total && m.total > 0 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"}`}>{m.total}</span>
                      </td>
                    ))}
                    <td className="px-3 py-3 text-center font-bold">{r.yearTotal.total}</td>
                    <td className="px-3 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.yearTotal.tertindakLanjuti}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-[11px] text-muted-foreground">Warna sel: hijau = semua selesai, kuning = ada aktif, merah = ada melebihi waktu/belum selesai.</p>
      </SectionCard>
    </div>
  );
}
