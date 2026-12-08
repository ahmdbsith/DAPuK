import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Printer, Users, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { computeStats } from "@/context/DapukContext";
import { sortUsersByHierarchy } from "@/lib/utils/user";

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

export function RekapPicPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { users, disposisi, visibleDisposisi } = useDapuk();
  const [selectedPic, setSelectedPic] = useState<string>("ALL");
  const isPic = profile?.role === "PIC";

  const picUsers = useMemo(() => sortUsersByHierarchy(users.filter((u) => u.role === "PIC")), [users]);

  const rows = useMemo(() => {
    const sourceUsers = isPic ? picUsers.filter((u) => u.id === profile?.id) : picUsers;
    return sourceUsers
      .filter((u) => selectedPic === "ALL" || u.id === selectedPic)
      .map((u) => {
        const list = disposisi.filter((d) => d.picId === u.id);
        const stats = computeStats(list);
        const rate = stats.total ? Math.round((stats.tertindakLanjuti / stats.total) * 100) : 0;
        const onTime = stats.tertindakLanjuti ? Math.round((stats.tepatWaktu / stats.tertindakLanjuti) * 100) : 0;
        return { u, list, stats, rate, onTime };
      })
      .sort((a, b) => b.stats.total - a.stats.total || a.u.nama.localeCompare(b.u.nama));
  }, [picUsers, disposisi, selectedPic, isPic, profile?.id]);

  const totals = useMemo(() => computeStats(isPic ? visibleDisposisi : (selectedPic === "ALL" ? disposisi : disposisi.filter((d) => d.picId === selectedPic))), [isPic, visibleDisposisi, selectedPic, disposisi]);

  const handleExport = () => {
    const header = ["Nama PIC", "Jabatan", "Total", "Tertindak Lanjuti", "Tidak Tertindak Lanjuti", "TL Tepat Waktu", "TL Melebihi Waktu", "% Selesai", "% Tepat Waktu"];
    const body = rows.map((r) => [r.u.nama, r.u.jabatan, r.stats.total, r.stats.tertindakLanjuti, r.stats.tidakTertindakLanjuti, r.stats.tepatWaktu, r.stats.melebihiWaktu, `${r.rate}%`, `${r.onTime}%`]);
    downloadCsv(`rekap-pic-dapuk-${new Date().toISOString().slice(0,10)}.csv`, [header, ...body]);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Laporan"
        title="Rekap Kinerja per PIC"
        description={isPic ? "Ringkasan kinerja disposisi Anda." : "Perbandingan kinerja tindak lanjut setiap PIC Kecamatan Sampung."}
        actions={<>
          <Button variant="outline" onClick={handleExport} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button>
          <Button variant="outline" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" /> Cetak</Button>
        </>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Jumlah Disposisi" value={totals.total} icon={Users} tone="slate" />
        <StatCard label="Tertindak Lanjuti" value={totals.tertindakLanjuti} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Tidak Tertindak Lanjuti" value={totals.tidakTertindakLanjuti} icon={AlertTriangle} tone="amber" />
        <StatCard label="TL Tepat Waktu" value={totals.tepatWaktu} icon={CheckCircle2} tone="emerald" />
        <StatCard label="TL Melebihi Waktu" value={totals.melebihiWaktu} icon={AlertTriangle} tone="red" />
      </div>

      {!isPic && (
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="max-w-sm">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Filter PIC</label>
              <Select value={selectedPic} onChange={setSelectedPic} aria-label="Filter PIC" options={[{ value: "ALL", label: "Semua PIC" }, ...picUsers.map((u) => ({ value: u.id, label: u.nama }))]} />
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Tabel Rekap per PIC</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="p-6"><EmptyState icon={Users} title="Belum ada data PIC" description="Data rekap akan muncul setelah ada akun PIC dan disposisi." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                    <th className="px-4 py-3">PIC</th>
                    <th className="px-4 py-3 text-center">Total</th>
                    <th className="px-4 py-3 text-center">Tertindak Lanjuti</th>
                    <th className="px-4 py-3 text-center">Tidak Tertindak Lanjuti</th>
                    <th className="px-4 py-3 text-center">TL Tepat Waktu</th>
                    <th className="px-4 py-3 text-center">TL Melebihi Waktu</th>
                    <th className="px-4 py-3 text-center">% Selesai</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, index) => (
                    <tr key={r.u.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{r.u.nama}</p>
                        <p className="text-xs text-muted-foreground">{r.u.jabatan}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">{r.stats.total}</td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.stats.tertindakLanjuti}</td>
                      <td className="px-4 py-3 text-center font-semibold text-amber-700 dark:text-amber-300">{r.stats.tidakTertindakLanjuti}</td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.stats.tepatWaktu}</td>
                      <td className="px-4 py-3 text-center font-semibold text-red-700 dark:text-red-300">{r.stats.melebihiWaktu}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${r.rate}%` }} /></div>
                          <span className="text-xs font-semibold">{r.rate}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi?pic=${encodeURIComponent(r.u.id)}`)}>Lihat Disposisi</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/60"><CardContent className="flex items-center gap-3 p-4"><div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><CheckCircle2 className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Rata-rata penyelesaian</p><p className="text-lg font-bold">{rows.length ? Math.round(rows.reduce((a,r)=>a+r.rate,0)/rows.length) + "%" : "0%"}</p></div></CardContent></Card>
        <Card className="border-border/60"><CardContent className="flex items-center gap-3 p-4"><div className="rounded-xl bg-sky-100 p-2 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"><TrendingUp className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Rata-rata tepat waktu</p><p className="text-lg font-bold">{rows.length ? Math.round(rows.reduce((a,r)=>a+r.onTime,0)/rows.length) + "%" : "0%"}</p></div></CardContent></Card>
        <Card className="border-border/60"><CardContent className="flex items-center gap-3 p-4"><div className="rounded-xl bg-amber-100 p-2 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><AlertTriangle className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">PIC perlu perhatian</p><p className="text-lg font-bold">{rows.filter((r)=>r.stats.melebihiWaktu > 0).length}</p></div></CardContent></Card>
      </div>
    </div>
  );
}
