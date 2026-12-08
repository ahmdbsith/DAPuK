import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Download, Printer, Clock } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES, STATUS_LABELS } from "@/constants";
import { formatDateTime, formatCountdown } from "@/lib/utils/format";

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

type Filter = "ALL" | "BELUM_SELESAI" | "SELESAI_TERLAMBAT" | "MASIH_PROSES_TAPI_LEWAT";

export function LaporanKeterlambatanPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { visibleDisposisi } = useDapuk();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [q, setQ] = useState("");
  const isPic = profile?.role === "PIC";

  const lateItems = useMemo(() => {
    return visibleDisposisi.filter((d) => {
      const due = new Date(d.tenggatWaktu).getTime();
      const overdueByTime = Number.isFinite(due) && due < Date.now();
      return d.status === "BELUM_SELESAI" || d.status === "SELESAI_TERLAMBAT" || (overdueByTime && (d.status === "BELUM_DIBACA" || d.status === "DIBACA" || d.status === "PROSES"));
    });
  }, [visibleDisposisi]);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return lateItems.filter((d) => {
      if (filter === "BELUM_SELESAI" && d.status !== "BELUM_SELESAI") return false;
      if (filter === "SELESAI_TERLAMBAT" && d.status !== "SELESAI_TERLAMBAT") return false;
      if (filter === "MASIH_PROSES_TAPI_LEWAT" && !(["BELUM_DIBACA","DIBACA","PROSES"].includes(d.status))) return false;
      if (!query) return true;
      const hay = `${d.nomorAgenda} ${d.perihal} ${d.picNama} ${d.asalSurat}`.toLowerCase();
      return hay.includes(query);
    }).sort((a, b) => new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime());
  }, [lateItems, filter, q]);

  const totalBelumSelesai = lateItems.filter((d) => d.status === "BELUM_SELESAI").length;
  const totalSelesaiTerlambat = lateItems.filter((d) => d.status === "SELESAI_TERLAMBAT").length;
  const totalProsesLewat = lateItems.filter((d) => ["BELUM_DIBACA","DIBACA","PROSES"].includes(d.status)).length;

  const exportCsv = () => {
    const header = ["Nomor Agenda", "Perihal", "PIC", "Tenggat", "Status", "Sisa/Info Waktu", "Kendala"];
    const body = rows.map((d) => [d.nomorAgenda, d.perihal, d.picNama, formatDateTime(d.tenggatWaktu), STATUS_LABELS[d.status], formatCountdown(d.tenggatWaktu).text, d.kendala || ""]);
    downloadCsv(`laporan-keterlambatan-${new Date().toISOString().slice(0,10)}.csv`, [header, ...body]);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Laporan"
        title="Laporan Keterlambatan"
        description={isPic ? "Daftar disposisi Anda yang terlambat atau melewati tenggat." : "Daftar disposisi yang terlambat/melewati tenggat untuk evaluasi dan intervensi."}
        actions={<><Button variant="outline" onClick={exportCsv} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button><Button variant="outline" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" /> Cetak</Button></>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Keterlambatan" value={lateItems.length} icon={AlertTriangle} tone="red" />
        <StatCard label="Belum Selesai" value={totalBelumSelesai} icon={Clock} tone="red" />
        <StatCard label="Selesai Terlambat" value={totalSelesaiTerlambat} icon={AlertTriangle} tone="amber" />
        <StatCard label="Proses Lewat Tenggat" value={totalProsesLewat} icon={Clock} tone="amber" />
      </div>

      <SectionCard title="Daftar Keterlambatan" description="Prioritaskan disposisi yang belum selesai atau masih proses tetapi sudah lewat tenggat.">
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari agenda/perihal/PIC..." className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30" />
          <Select value={filter} onChange={(v) => setFilter(v as Filter)} options={[
            { value: "ALL", label: "Semua keterlambatan" },
            { value: "BELUM_SELESAI", label: "Belum selesai (lewat tenggat)" },
            { value: "SELESAI_TERLAMBAT", label: "Selesai tapi terlambat" },
            { value: "MASIH_PROSES_TAPI_LEWAT", label: "Masih proses tapi lewat tenggat" },
          ]} />
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={Clock} title="Tidak ada keterlambatan" description="Tidak ada disposisi terlambat pada filter ini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                  <th className="px-4 py-3">Agenda / Perihal</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Tenggat</th>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d, index) => {
                  const cd = formatCountdown(d.tenggatWaktu);
                  return (
                    <tr key={d.id} className="border-b border-border/40 align-top hover:bg-muted/20">
                      <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{d.nomorAgenda}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{d.perihal}</p>
                        {d.kendala && <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">Kendala: {d.kendala}</p>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{d.picNama || "-"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(d.tenggatWaktu)}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-red-700 dark:text-red-300">{cd.text}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                          {STATUS_LABELS[d.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)}>Buka</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
