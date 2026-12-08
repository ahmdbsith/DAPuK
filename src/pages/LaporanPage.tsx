import { useEffect, useMemo, useRef, useState } from "react";
import { Printer, Download, X, FileText } from "lucide-react";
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
import { getDocById } from "@/lib/firebase/firestore";
import { DEFAULT_PRINT_SETTINGS, mergePrintSettings, resolveKopLogoSrc, type PrintSettings } from "@/lib/printSettings";

const STATUS_OPTIONS: { value: "ALL" | DisposisiStatus; label: string }[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "BELUM_DIBACA", label: "Belum Dibaca" },
  { value: "DIBACA", label: "Dibaca" },
  { value: "PROSES", label: "Proses Tindak Lanjut" },
  { value: "SELESAI_TEPAT", label: "Selesai (Tepat Waktu)" },
  { value: "SELESAI_TERLAMBAT", label: "Selesai (Melebihi Waktu)" },
  { value: "BELUM_SELESAI", label: "Belum Selesai" },
];

function esc(v: unknown) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusTextColor(status: DisposisiStatus) {
  switch (status) {
    case "SELESAI_TEPAT":
      return { bg: "#dcfce7", fg: "#166534", border: "#86efac" };
    case "SELESAI_TERLAMBAT":
      return { bg: "#fee2e2", fg: "#991b1b", border: "#fca5a5" };
    case "BELUM_SELESAI":
      return { bg: "#fee2e2", fg: "#991b1b", border: "#fca5a5" };
    case "PROSES":
      return { bg: "#ffedd5", fg: "#9a3412", border: "#fdba74" };
    case "DIBACA":
      return { bg: "#e0f2fe", fg: "#075985", border: "#7dd3fc" };
    default:
      return { bg: "#f1f5f9", fg: "#334155", border: "#cbd5e1" };
  }
}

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
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [printSettings, setPrintSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await getDocById<Record<string, unknown>>("dapuk_settings", "print");
        if (active && raw) setPrintSettings(mergePrintSettings(raw));
      } catch {
        // fallback default
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const base = isPic ? visibleDisposisi : disposisi;
  const picUsers = sortUsersByHierarchy(users.filter((u) => u.role === "PIC"));

  const filtered = useMemo(() => {
    return base
      .filter((d) => {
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
      })
      .sort((a, b) => new Date(a.tanggalDisposisi).getTime() - new Date(b.tanggalDisposisi).getTime());
  }, [base, status, picId, isPic, fromDate, toDate]);

  const stats = useMemo(() => computeStats(filtered), [filtered]);

  const perPic = useMemo(() => {
    if (isPic) return [];
    return picUsers
      .map((u) => {
        const list = base.filter((d) => d.picId === u.id);
        const s = computeStats(list);
        return { user: u, ...s };
      })
      .filter((r) => r.total > 0 || true);
  }, [isPic, picUsers, base]);

  const printedAt = new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
  const printedDate = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const periodeLabel = `${fromDate ? formatDate(fromDate) : "-"} s/d ${toDate ? formatDate(toDate) : "-"}`;
  const picFilterLabel = !isPic && picId !== "ALL" ? (picUsers.find((p) => p.id === picId)?.displayName || picId) : "Semua PIC";
  const statusFilterLabel = status !== "ALL" ? STATUS_LABELS[status] : "Semua Status";

  const exportCsv = () => {
    const header = ["No", "Nomor Agenda", "Nomor Surat", "Perihal", "Asal Surat", "PIC", "Jabatan", "Tanggal Disposisi", "Tenggat", "Progress", "Status", "Bukti Pelaporan", "Kendala"];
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
    const csvEsc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((r) => r.map(csvEsc).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-disposisi-dapuk-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV berhasil dibuat", description: `${rows.length} data berhasil diekspor.`, variant: "success" });
  };

  const buildReportHtml = () => {
    const kop = printSettings.kop;
    const ttd = printSettings.tandaTangan;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const logoLeft = kop.showLogo ? resolveKopLogoSrc(kop.logoLeftUrl) : "";
    const logoRight = kop.showLogo ? resolveKopLogoSrc(kop.logoRightUrl) : "";
    const logoLeftAbs = logoLeft ? (logoLeft.startsWith("http") ? logoLeft : origin + logoLeft) : "";
    const logoRightAbs = logoRight ? (logoRight.startsWith("http") ? logoRight : origin + logoRight) : "";
    const signDate = `${esc(ttd.kota || "Sampung")}, ${esc(printedDate)}`;
    const signName = (ttd.nama || "").trim();
    const signNip = (ttd.nip || "").trim();
    const signJabatan = (ttd.jabatan || "").trim();

    const rowsHtml = filtered
      .map((d, i) => {
        const st = statusTextColor(d.status);
        return `<tr>
          <td class="c col-no">${i + 1}</td>
          <td>
            <div class="main">${esc(d.perihal)}</div>
            <div class="sub">${esc(d.nomorAgenda)} • ${esc(d.nomorSurat)}</div>
            <div class="sub">Asal: ${esc(d.asalSurat)}</div>
          </td>
          <td>
            <div class="main">${esc(d.picNama || "-")}</div>
            <div class="sub">${esc(d.picJabatan || "-")}</div>
          </td>
          <td class="nowrap">
            <div>${esc(formatDate(d.tanggalDisposisi, "dd/MM/yyyy"))}</div>
            <div class="sub">Tenggat: ${esc(formatDate(d.tenggatWaktu, "dd/MM/yyyy HH:mm"))}</div>
          </td>
          <td class="c">${esc(d.progress)}%</td>
          <td class="c"><span class="badge" style="background:${st.bg};color:${st.fg};border:1px solid ${st.border};">${esc(STATUS_LABELS[d.status])}</span></td>
          <td class="c">${d.buktiPelaporan ? '<span class="ok">Ada</span>' : '<span class="muted">-</span>'}</td>
        </tr>`;
      })
      .join("");

    return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Rekap Disposisi DAPuK</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; font-size: 9.5px; line-height: 1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { padding: 10mm 10mm 10mm 10mm; width: 297mm; min-height: 210mm; margin: 0 auto; background: #fff; }
  .kop { display: grid; grid-template-columns: 80px 1fr 80px; align-items: center; gap: 8px; border-bottom: 2.5px solid #0f172a; padding-bottom: 7px; margin-bottom: 8px; }
  .kop-logo { width: 74px; height: 74px; object-fit: contain; display: block; margin: 0 auto; }
  .kop-logo.empty { visibility: hidden; }
  .kop-text { text-align: center; min-width: 0; }
  .kop .org { font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; margin: 0; }
  .kop .unit { font-size: 14px; font-weight: 800; text-transform: uppercase; margin: 2px 0 0; letter-spacing: .2px; }
  .kop .sub { font-size: 9px; font-weight: 600; margin: 4px 0 0; color: #1e293b; }
  .kop .alamat { font-size: 8.2px; color: #334155; margin: 2px 0 0; line-height: 1.35; }
  .report-title { text-align: center; margin: 0 0 8px; }
  .report-title .title { font-size: 11px; font-weight: 700; margin: 0; text-transform: uppercase; letter-spacing: .2px; }
  .report-title .sub { font-size: 8.5px; color: #334155; margin: 3px 0 0; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 18px; margin: 0 0 8px; font-size: 9px; }
  .meta span { color: #475569; }
  .meta b { color: #0f172a; font-weight: 700; }
  .summary { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin: 0 0 8px; }
  .stat { border: 1px solid #cbd5e1; border-radius: 6px; padding: 5px 8px; background: #f8fafc; min-width: 0; }
  .stat .label { font-size: 7.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; color: #475569; margin: 0; line-height: 1.3; }
  .stat .value { font-size: 17px; font-weight: 800; margin: 2px 0 0; color: #0f172a; line-height: 1.1; }
  .stat.green { background: #ecfdf5; border-color: #a7f3d0; } .stat.green .value { color: #166534; }
  .stat.amber { background: #fffbeb; border-color: #fde68a; } .stat.amber .value { color: #92400e; }
  .stat.red { background: #fef2f2; border-color: #fecaca; } .stat.red .value { color: #991b1b; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  thead { display: table-header-group; }
  tfoot { display: table-footer-group; }
  th, td { border: 1px solid #7f8ea3; padding: 4px 5px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
  th { background: #dde7f3; color: #0f172a; font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .2px; text-align: left; vertical-align: middle; }
  td { font-size: 8.6px; color: #0f172a; }
  .c { text-align: center; }
  .nowrap { white-space: nowrap; }
  .col-no { width: 28px; text-align: center; }
  .main { font-weight: 700; color: #0f172a; margin: 0; line-height: 1.3; }
  .sub { color: #475569; font-size: 7.8px; margin-top: 2px; line-height: 1.3; }
  .muted { color: #64748b; }
  .ok { color: #166534; font-weight: 700; }
  .badge { display: inline-block; padding: 2px 5px; border-radius: 10px; font-size: 7px; font-weight: 700; line-height: 1.25; white-space: normal; text-align: center; }
  .footer { margin-top: 10px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; page-break-inside: avoid; }
  .note { font-size: 8px; color: #475569; max-width: 62%; line-height: 1.4; }
  .sign { text-align: center; font-size: 9.5px; min-width: 220px; color: #0f172a; }
  .sign p { margin: 0; }
  .sign .space { height: 56px; }
  .sign .name { font-weight: 700; text-decoration: underline; min-height: 14px; }
  .sign .nip { font-size: 8.5px; margin-top: 1px; min-height: 12px; }
  .empty { text-align: center; padding: 18px; color: #64748b; font-style: italic; }
  tr { page-break-inside: avoid; }
  @media screen {
    body { background: #e5e7eb; padding: 12px; }
    .sheet { box-shadow: 0 1px 4px rgba(0,0,0,.12); }
  }
</style>
</head>
<body>
  <div class="sheet">
  <div class="kop">
    ${logoLeftAbs ? `<img class="kop-logo" src="${esc(logoLeftAbs)}" alt="Logo" />` : `<div class="kop-logo empty"></div>`}
    <div class="kop-text">
      <p class="org">${esc(kop.instansi1 || APP_ORG)}</p>
      <p class="unit">${esc(kop.instansi2 || APP_UNIT)}</p>
      ${kop.sub ? `<p class="sub">${esc(kop.sub)}</p>` : ""}
      ${kop.alamat ? `<p class="alamat">${esc(kop.alamat)}</p>` : ""}
    </div>
    ${logoRightAbs ? `<img class="kop-logo" src="${esc(logoRightAbs)}" alt="Logo" />` : `<div class="kop-logo empty"></div>`}
  </div>

  <div class="report-title">
    <p class="title">Rekapitulasi Laporan Kinerja Tindak Lanjut Disposisi (DAPuK)</p>
    <p class="sub">Dokumen cetak sistem DAPuK • Dicetak: ${esc(printedAt)}</p>
  </div>

  <div class="meta">
    <div><span>Periode</span> : <b>${esc(periodeLabel)}</b></div>
    <div><span>Dicetak oleh</span> : <b>${esc(profile?.displayName || "-")}</b></div>
    <div><span>Status</span> : <b>${esc(statusFilterLabel)}</b></div>
    <div><span>PIC</span> : <b>${esc(isPic ? (profile?.displayName || "PIC") : picFilterLabel)}</b></div>
  </div>

  <div class="summary">
    <div class="stat"><p class="label">Jumlah Disposisi</p><p class="value">${stats.total}</p></div>
    <div class="stat green"><p class="label">Tertindak Lanjuti</p><p class="value">${stats.tertindakLanjuti}</p></div>
    <div class="stat amber"><p class="label">Tidak Tertindak Lanjuti</p><p class="value">${stats.tidakTertindakLanjuti}</p></div>
    <div class="stat green"><p class="label">TL Tepat Waktu</p><p class="value">${stats.tepatWaktu}</p></div>
    <div class="stat red"><p class="label">TL Melebihi Waktu</p><p class="value">${stats.melebihiWaktu}</p></div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="c col-no">No</th>
        <th style="width:30%;">Perihal / Nomor Surat</th>
        <th style="width:17%;">PIC / Jabatan</th>
        <th style="width:16%;">Tanggal / Tenggat</th>
        <th class="c" style="width:6%;">Progres</th>
        <th class="c" style="width:16%;">Status</th>
        <th class="c" style="width:7%;">Bukti</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7" class="empty">Tidak ada data disposisi untuk filter yang dipilih.</td></tr>'}
    </tbody>
  </table>

  <div class="footer">
    <div class="note">${esc(printSettings.footer || `Dokumen ini dihasilkan dari sistem DAPuK (${APP_UNIT}). Data yang tercetak menyesuaikan filter yang dipilih pada saat cetak.`)}</div>
    <div class="sign">
      <p>${signDate}</p>
      <p>Mengetahui,</p>
      <p><b>${esc(signJabatan || "Pimpinan")}</b></p>
      <div class="space"></div>
      <p class="name">${signName ? esc(signName) : " "}</p>
      ${signNip ? `<p class="nip">NIP. ${esc(signNip)}</p>` : `<p class="nip">&nbsp;</p>`}
    </div>
  </div>
  </div>
</body>
</html>`;
  };
  const reportHtml = useMemo(() => {
    if (!showPdfPreview) return "";
    return buildReportHtml();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPdfPreview, filtered, stats, printedAt, printedDate, periodeLabel, statusFilterLabel, picFilterLabel, profile?.displayName, isPic, printSettings]);

  const handlePrintPdf = () => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  };

  return (
    <div className="space-y-5">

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
              <p className="mt-1 text-xs text-muted-foreground">Sesuaikan filter, lalu unduh CSV atau cetak/simpan PDF rincian disposisi.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <Button variant="outline" onClick={exportCsv} className="h-9 gap-2 px-2 sm:px-3">
                <Download className="h-4 w-4" /> CSV
              </Button>
              <Button variant="outline" onClick={() => setShowPdfPreview(true)} className="h-9 gap-2 px-2 sm:px-3">
                <Printer className="h-4 w-4" />
                <span className="sm:hidden">Cetak PDF</span>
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

      {showPdfPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 print:hidden">
          <div className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">Preview Cetak / PDF Laporan</p>
                    <p className="text-[11px] text-muted-foreground">Periksa tampilan laporan, lalu cetak atau simpan sebagai PDF.</p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfPreview(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Tutup preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5 sm:px-5">
              <p className="text-[11px] text-muted-foreground">
                {filtered.length} data • {periodeLabel} • {statusFilterLabel}{!isPic ? ` • ${picFilterLabel}` : ""}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setShowPdfPreview(false)} className="h-9">
                  Tutup
                </Button>
                <Button onClick={handlePrintPdf} className="h-9 gap-2">
                  <Printer className="h-4 w-4" /> Cetak / Simpan PDF
                </Button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-slate-200/70 p-2 sm:p-4 dark:bg-slate-900/60">
              <div className="mx-auto flex min-h-full justify-center" style={{ minWidth: "max-content" }}>
                <iframe
                  ref={iframeRef}
                  title="Preview PDF Laporan Disposisi"
                  srcDoc={reportHtml}
                  className="rounded-lg border border-slate-300 bg-white shadow-sm dark:border-slate-700"
                  style={{ width: "297mm", height: "72dvh", minHeight: "210mm", maxWidth: "none" }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
