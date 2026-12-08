import { useMemo, useState } from "react";
import { Printer, Download } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk, computeStats } from "@/context/DapukContext";
import { APP_ORG, APP_UNIT, STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES } from "@/constants";
import { sortUsersByHierarchy } from "@/lib/utils/user";
import type { DisposisiStatus } from "@/types";
import { formatDate, formatDateTime } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/useToast";

const STATUS_OPTIONS: { value: "ALL" | DisposisiStatus; label: string }[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "BELUM_DIBACA", label: "Belum Dibaca" },
  { value: "DIBACA", label: "Dibaca" },
  { value: "PROSES", label: "Proses Tindak Lanjut" },
  { value: "SELESAI_TEPAT", label: "Selesai (Tepat Waktu)" },
  { value: "SELESAI_TERLAMBAT", label: "Selesai (Melebihi Waktu)" },
  { value: "BELUM_SELESAI", label: "Belum Selesai" },
];

export function LaporanPage() {
  const { profile } = useAuth();
  const { visibleDisposisi, disposisi, users } = useDapuk();
  const role = profile?.role ?? "PIC";
  const isPic = role === "PIC";

  const [status, setStatus] = useState<"ALL" | DisposisiStatus>("ALL");
  const [picId, setPicId] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [tab, setTab] = useState<"rekap" | "rincian">("rincian");

  const base = isPic ? visibleDisposisi : disposisi;
  const picUsers = sortUsersByHierarchy(users.filter((u) => u.role === "PIC"));

  const filtered = useMemo(() => {
    return base.filter((d) => {
      if (status !== "ALL" && d.status !== status) return false;
      if (!isPic && picId !== "ALL" && d.picId !== picId) return false;
      if (fromDate) {
        const from = new Date(fromDate + "T00:00:00").getTime();
        if (new Date(d.tanggalDisposisi).getTime() < from) return false;
      }
      if (toDate) {
        const to = new Date(toDate + "T23:59:59").getTime();
        if (new Date(d.tanggalDisposisi).getTime() > to) return false;
      }
      return true;
    }).sort((a, b) => new Date(a.tanggalDisposisi).getTime() - new Date(b.tanggalDisposisi).getTime());
  }, [base, status, picId, isPic, fromDate, toDate]);

  const stats = useMemo(() => computeStats(filtered), [filtered]);

  const perPic = useMemo(() => {
    if (isPic) return [];
    return picUsers.map((u) => {
      const list = base.filter((d) => d.picId === u.id);
      const s = computeStats(list);
      return { user: u, ...s };
    }).filter((r) => r.total > 0 || true);
  }, [isPic, picUsers, base]);

  const printedAt = new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });

  const exportCsv = () => {
    const header = ["No","Nomor Agenda","Nomor Surat","Perihal","Asal Surat","PIC","Jabatan","Tanggal Disposisi","Tenggat","Progress","Status","Bukti Pelaporan","Kendala"];
    const rows = filtered.map((d, i) => [
      i + 1,
      d.nomorAgenda,
      d.nomorSurat,
      d.perihal,
      d.asalSurat,
      d.picNama,
      d.picJabatan,
      formatDateTime(d.tanggalDisposisi),
      formatDateTime(d.tenggatWaktu),
      `${d.progress}%`,
      STATUS_LABELS[d.status],
      d.buktiPelaporan?.name || "-",
      (d.kendala || "-").replace(/\n/g, " "),
    ]);
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-disposisi-dapuk-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV berhasil dibuat", description: `${rows.length} data berhasil diekspor.`, variant: "success" });
  };

  const exportExcel = () => {
    const header = ["No","Nomor Agenda","Nomor Surat","Perihal","Asal Surat","PIC","Jabatan","Tanggal Disposisi","Tenggat","Progress","Status","Bukti Pelaporan","Kendala"];
    const rows = filtered.map((d, i) => [
      i + 1, d.nomorAgenda, d.nomorSurat, d.perihal, d.asalSurat, d.picNama, d.picJabatan,
      formatDateTime(d.tanggalDisposisi), formatDateTime(d.tenggatWaktu), `${d.progress}%`,
      STATUS_LABELS[d.status], d.buktiPelaporan?.name || "-", (d.kendala || "-")
    ]);
    const esc = (v: unknown) => String(v ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>table{border-collapse:collapse}th,td{border:1px solid #999;padding:6px;font-size:12px}th{background:#e8eef7}</style></head><body>
      <h3>Rekap Disposisi DAPuK - Kecamatan Sampung</h3>
      <p>Dicetak: ${esc(printedAt)}</p>
      <table><thead><tr>${header.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-disposisi-dapuk-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "Excel berhasil dibuat", description: `${rows.length} data berhasil diekspor.`, variant: "success" });
  };

  return (
    <div className="space-y-5">

      {/* Print header */}
      <div className="hidden print:block">
        <div className="border-b-2 border-slate-800 pb-3 text-center">
          <p className="text-sm font-bold uppercase tracking-wide">{APP_ORG}</p>
          <p className="text-base font-extrabold uppercase">{APP_UNIT}</p>
          <p className="mt-2 text-sm font-semibold">REKAPITULASI LAPORAN KINERJA TINDAK LANJUT DISPOSISI (DAPuK)</p>
          <p className="mt-1 text-xs text-slate-600">Dicetak: {printedAt} • Oleh: {profile?.displayName}</p>
          <p className="mt-1 text-xs text-slate-600">Periode: {fromDate ? formatDate(fromDate) : "-"} s/d {toDate ? formatDate(toDate) : "-"} {status !== "ALL" ? `• Status: ${STATUS_LABELS[status]}` : ""} {!isPic && picId !== "ALL" ? `• PIC: ${(picUsers.find(p=>p.id===picId)?.displayName || picId)}` : ""}</p>
        </div>
      </div>


      {!isPic && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-border/60 bg-card p-2 shadow-sm print:hidden">
          {([
            { key: "rincian" as const, label: `Daftar Rincian Disposisi (${filtered.length})` },
            { key: "rekap" as const, label: "Rekap per PIC (Seluruh Staf)" },
          ]).map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Per PIC recap (admin/pimpinan) */}
      {!isPic && (
        <Card className={`min-w-0 border-border/60 ${tab === "rekap" ? "" : "hidden print:block"}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Rekap per PIC (Seluruh Staf)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile cards */}
            <div className="divide-y divide-border/50 border-t border-border/60 print:hidden lg:hidden">
              {perPic.map((r) => {
                const pct = r.total === 0 ? 0 : Math.round((r.tertindakLanjuti / r.total) * 100);
                return (
                  <div key={r.user.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{r.user.displayName}</p>
                        <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">{r.user.jabatan}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          pct >= 80
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                            : pct >= 50
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200"
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-5 gap-1.5">
                      {[
                        { label: "Total", value: r.total, cls: "text-foreground", title: "Total disposisi" },
                        { label: "TL", value: r.tertindakLanjuti, cls: "text-emerald-700 dark:text-emerald-300", title: "Tertindak lanjuti" },
                        { label: "Belum", value: r.tidakTertindakLanjuti, cls: "text-amber-700 dark:text-amber-300", title: "Belum tertindak lanjuti" },
                        { label: "Tepat", value: r.tepatWaktu, cls: "text-emerald-700 dark:text-emerald-300", title: "Tepat waktu" },
                        { label: "Lewat", value: r.melebihiWaktu, cls: "text-red-700 dark:text-red-300", title: "Melebihi waktu" },
                      ].map((s) => (
                        <div key={s.label} title={s.title} className="rounded-lg bg-muted/40 px-1 py-1.5 text-center">
                          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">{s.label}</p>
                          <p className={`mt-0.5 text-sm font-bold ${s.cls}`}>{s.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto border-t border-border/60 print:block lg:block">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                    <th className="px-4 py-3">PIC / Jabatan</th>
                    <th className="px-4 py-3 text-center">Total</th>
                    <th className="px-4 py-3 text-center">Tertindak Lanjuti</th>
                    <th className="px-4 py-3 text-center">Belum TL</th>
                    <th className="px-4 py-3 text-center">Tepat Waktu</th>
                    <th className="px-4 py-3 text-center">Melebihi Waktu</th>
                    <th className="px-4 py-3 text-center">% Selesai</th>
                  </tr>
                </thead>
                <tbody>
                  {perPic.map((r, index) => {
                    const pct = r.total === 0 ? 0 : Math.round((r.tertindakLanjuti / r.total) * 100);
                    return (
                      <tr key={r.user.id} className="border-b border-border/40 last:border-0">
                        <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground">{r.user.displayName}</p>
                          <p className="text-xs text-muted-foreground">{r.user.jabatan}</p>
                        </td>
                        <td className="px-4 py-3 text-center font-semibold">{r.total}</td>
                        <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.tertindakLanjuti}</td>
                        <td className="px-4 py-3 text-center font-semibold text-amber-700 dark:text-amber-300">{r.tidakTertindakLanjuti}</td>
                        <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.tepatWaktu}</td>
                        <td className="px-4 py-3 text-center font-semibold text-red-700 dark:text-red-300">{r.melebihiWaktu}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${pct >= 80 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200" : pct >= 50 ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200" : "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200"}`}>{pct}%</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detail table */}
      <div className={`space-y-5 ${(isPic || tab === "rincian") ? "" : "hidden print:block"}`}>
      {/* Filters */}
      <Card className="border-border/60 print:hidden">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">Filter & Ekspor Laporan</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Sesuaikan filter, lalu unduh atau cetak rincian disposisi.</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0">
              <Button variant="outline" onClick={exportCsv} className="h-9 gap-2 px-2 sm:px-3">
                <Download className="h-4 w-4" /> CSV
              </Button>
              <Button variant="outline" onClick={exportExcel} className="h-9 gap-2 px-2 sm:px-3">
                <Download className="h-4 w-4" /> Excel
              </Button>
              <Button variant="outline" onClick={() => window.print()} className="h-9 gap-2 px-2 sm:px-3">
                <Printer className="h-4 w-4" />
                <span className="sm:hidden">Cetak</span>
                <span className="hidden sm:inline">Cetak / PDF</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 lg:items-end">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
              <Select
                value={status}
                onChange={(value) => setStatus(value as any)}
                aria-label="Filter status"
                options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
              />
            </div>
            {!isPic && (
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">PIC Pelaksana</label>
                <Select
                  value={picId}
                  onChange={setPicId}
                  aria-label="Filter PIC"
                  options={[{ value: "ALL", label: "Semua PIC" }, ...picUsers.map((u) => ({ value: u.id, label: `${u.displayName} – ${u.jabatan}` }))]}
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Dari Tanggal</label>
              <DatePicker value={fromDate} onChange={setFromDate} aria-label="Dari tanggal" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Sampai Tanggal</label>
              <DatePicker value={toDate} onChange={setToDate} aria-label="Sampai tanggal" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-5">
        {[
          { label: "Jumlah Disposisi", value: stats.total, cls: "text-foreground bg-card border-border" },
          { label: "Tertindak Lanjuti", value: stats.tertindakLanjuti, cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-900/60" },
          { label: "Tidak Tertindak Lanjuti", value: stats.tidakTertindakLanjuti, cls: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/30 dark:border-amber-900/60" },
          { label: "TL Tepat Waktu", value: stats.tepatWaktu, cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-900/60" },
          { label: "TL Melebihi Waktu", value: stats.melebihiWaktu, cls: "text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/30 dark:border-red-900/60" },
        ].map((c, i) => (
          <div key={c.label} className={`rounded-xl border p-3 sm:p-4 ${c.cls} ${i === 4 ? "col-span-2 xl:col-span-1" : ""}`}>
            <p className="text-[10px] font-semibold uppercase leading-tight tracking-wide opacity-80 sm:text-[11px]">{c.label}</p>
            <p className="mt-1 text-2xl font-black leading-none sm:mt-2 sm:text-3xl">{c.value}</p>
          </div>
        ))}
      </div>

      <Card className="min-w-0 border-border/60">

        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Daftar Rincian Disposisi ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile cards */}
          <div className="divide-y divide-border/50 border-t border-border/60 print:hidden lg:hidden">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Tidak ada data.</div>
            ) : filtered.map((d, i) => (
              <div key={d.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-semibold text-foreground">{d.perihal}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">#{i + 1} • {d.nomorAgenda} • {d.asalSurat}</p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                    {STATUS_LABELS[d.status]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <p className="truncate">PIC: <span className="font-medium text-foreground">{d.picNama}</span></p>
                  <p className="truncate text-right">Tenggat: <span className="font-medium text-foreground">{formatDate(d.tenggatWaktu, "dd/MM/yyyy")}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${d.progress >= 100 ? "bg-emerald-500" : "bg-sky-500"}`} style={{ width: `${d.progress}%` }} />
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-foreground">{d.progress}%</span>
                  {d.buktiPelaporan && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">Bukti</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto border-t border-border/60 print:block lg:block">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">No. Agenda / Perihal</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Tenggat</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Bukti</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">Tidak ada data.</td></tr>
                ) : filtered.map((d, i) => (
                  <tr key={d.id} className="border-b border-border/40 align-top last:border-0">
                    <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{d.perihal}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{d.nomorAgenda} • {d.asalSurat}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{d.picNama}</p>
                      <p className="text-xs text-muted-foreground">{d.picJabatan}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p>{formatDate(d.tenggatWaktu, "dd/MM/yyyy")}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(d.tenggatWaktu, "HH:mm")} WIB</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                          <div className={`h-full rounded-full ${d.progress >= 100 ? "bg-emerald-500" : "bg-sky-500"}`} style={{ width: `${d.progress}%` }} />
                        </div>
                        <span className="text-xs font-medium">{d.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                        {STATUS_LABELS[d.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {d.buktiPelaporan ? <span className="font-medium text-emerald-700 dark:text-emerald-300">Ada</span> : <span className="text-muted-foreground">-</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      </div>

      <div className="hidden print:block pt-8 text-sm">
        <div className="flex justify-end">
          <div className="text-center">
            <p>Sampung, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="mt-1">Mengetahui,</p>
            <p className="font-semibold">Pimpinan</p>
            <div className="h-20" />
            <p className="font-semibold underline">BAMBANG PRIYONO, S.Sos., M.M.</p>
            <p className="text-xs">NIP. 197306151998031005</p>
          </div>
        </div>
      </div>
    </div>
  );
}
