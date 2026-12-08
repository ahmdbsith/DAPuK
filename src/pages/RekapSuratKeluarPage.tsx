import { useEffect, useMemo, useState } from "react";
import { Download, Mail, Send, FileClock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { canUseFirebase, subscribeSuratKeluar } from "@/services/dapukApi";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";

interface DraftSuratKeluar {
  id: string;
  disposisiId: string;
  nomorKeluar: string;
  tanggal: string;
  perihal: string;
  kepada: string;
  isiRingkas: string;
  status: "DRAFT" | "TERKIRIM";
  dibuatOleh: string;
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

export function RekapSuratKeluarPage() {
  const { profile, user } = useAuth();
  const { visibleDisposisi } = useDapuk();
  const [items, setItems] = useState<DraftSuratKeluar[]>([]);
  const canManage = profile?.role === "ADMIN" || profile?.role === "PIMPINAN";

  useEffect(() => {
    if (!canUseFirebase()) return;
    const unsub = subscribeSuratKeluar<DraftSuratKeluar>((data) => {
      if (Array.isArray(data)) setItems(data as DraftSuratKeluar[]);
    });
    return () => { try { unsub(); } catch { /* noop */ } };
  }, []);

  const scoped = useMemo(() => {
    if (canManage) return items;
    return items.filter((d) => visibleDisposisi.some((x) => x.id === d.disposisiId && x.picId === user?.uid));
  }, [items, canManage, visibleDisposisi, user?.uid]);

  const draft = scoped.filter((x) => x.status === "DRAFT").length;
  const terkirim = scoped.filter((x) => x.status === "TERKIRIM").length;

  const exportCsv = () => {
    const header = ["Nomor Keluar", "Tanggal", "Perihal", "Kepada", "Status", "Dibuat Oleh"];
    const rows = scoped.map((d) => [d.nomorKeluar, d.tanggal, d.perihal, d.kepada, d.status, d.dibuatOleh]);
    downloadCsv(`rekap-surat-keluar-${new Date().toISOString().slice(0,10)}.csv`, [header, ...rows]);
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Rekap Surat Keluar" description="Ringkasan register surat keluar/balasan disposisi." actions={<Button variant="outline" onClick={exportCsv} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Surat" value={scoped.length} icon={Mail} tone="slate" />
        <StatCard label="Draft" value={draft} icon={FileClock} tone="amber" />
        <StatCard label="Terkirim" value={terkirim} icon={Send} tone="emerald" />
      </div>
      <SectionCard title="Daftar Surat Keluar" description="Data diambil dari register surat keluar.">
        {scoped.length === 0 ? <EmptyState icon={Mail} title="Belum ada surat keluar" description="Buat surat keluar dari disposisi yang sudah selesai." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead><tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                <th className="px-4 py-3">Nomor</th><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Perihal</th><th className="px-4 py-3">Kepada</th><th className="px-4 py-3">Status</th>
              </tr></thead>
              <tbody>
                {scoped.map((d, index) => (
                  <tr key={d.id} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                    <td className="px-4 py-3 font-medium">{d.nomorKeluar}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.tanggal}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.perihal}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.kepada}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${d.status === "TERKIRIM" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>{d.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
