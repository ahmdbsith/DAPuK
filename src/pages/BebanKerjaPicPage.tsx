import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES } from "@/constants";
import { sortUsersByHierarchy } from "@/lib/utils/user";
import { formatDateTime, formatCountdown } from "@/lib/utils/format";

export function BebanKerjaPicPage() {
  const navigate = useNavigate();
  const { users, disposisi } = useDapuk();
  const [selectedPic, setSelectedPic] = useState("ALL");

  const pics = useMemo(() => sortUsersByHierarchy(users.filter((u) => u.role === "PIC")), [users]);

  const rows = useMemo(() => {
    return pics
      .filter((u) => selectedPic === "ALL" || u.id === selectedPic)
      .map((u) => {
        const items = disposisi.filter((d) => d.picId === u.id);
        const aktif = items.filter((d) => ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status));
        const selesai = items.filter((d) => ["SELESAI_TEPAT", "SELESAI_TERLAMBAT"].includes(d.status));
        const overdue = aktif.filter((d) => new Date(d.tenggatWaktu).getTime() < Date.now() || d.status === "BELUM_SELESAI");
        const dueSoon = aktif.filter((d) => {
          const ms = new Date(d.tenggatWaktu).getTime() - Date.now();
          return ms >= 0 && ms <= 24 * 60 * 60 * 1000;
        });
        return { u, items, aktif, selesai, overdue, dueSoon };
      });
  }, [pics, disposisi, selectedPic]);

  const totalAktif = rows.reduce((a, r) => a + r.aktif.length, 0);
  const totalOverdue = rows.reduce((a, r) => a + r.overdue.length, 0);
  const totalDueSoon = rows.reduce((a, r) => a + r.dueSoon.length, 0);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Monitoring" title="Beban Kerja PIC" description="Lihat beban tugas aktif, overdue, dan prioritas per PIC." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="PIC Ditampilkan" value={rows.length} icon={Users} tone="slate" />
        <StatCard label="Tugas Aktif" value={totalAktif} icon={Clock} tone="amber" />
        <StatCard label="Overdue" value={totalOverdue} icon={AlertTriangle} tone="red" />
        <StatCard label="Jatuh Tempo <= 24 Jam" value={totalDueSoon} icon={CheckCircle2} tone="sky" />
      </div>

      <SectionCard title="Filter" description="Pilih PIC untuk melihat beban kerja spesifik.">
        <div className="max-w-sm">
          <Select value={selectedPic} onChange={setSelectedPic} options={[{ value: "ALL", label: "Semua PIC" }, ...pics.map((u) => ({ value: u.id, label: u.nama }))]} />
        </div>
      </SectionCard>

      {rows.length === 0 ? <EmptyState icon={Users} title="Tidak ada data PIC" description="Belum ada PIC yang cocok." /> : (
        <div className="space-y-5">
          {rows.map((r) => (
            <SectionCard
              key={r.u.id}
              title={r.u.nama}
              description={`${r.u.jabatan || "-"} • Total: ${r.items.length} • Aktif: ${r.aktif.length} • Selesai: ${r.selesai.length}`}
              actions={<Button variant="outline" size="sm" onClick={() => navigate(`/disposisi?pic=${encodeURIComponent(r.u.id)}`)}>Lihat semua disposisi</Button>}
            >
              {r.aktif.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Tidak ada tugas aktif.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-sm">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th scope="col" className="w-12 px-3 py-3 text-center">No</th>
                        <th className="px-3 py-3">Agenda</th>
                        <th className="px-3 py-3">Perihal</th>
                        <th className="px-3 py-3">Tenggat</th>
                        <th className="px-3 py-3">Sisa Waktu</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.aktif
                        .sort((a, b) => new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime())
                        .map((d, index) => {
                          const cd = formatCountdown(d.tenggatWaktu);
                          return (
                            <tr key={d.id} className="border-b border-border/40 hover:bg-muted/20">
                              <td className="px-3 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                              <td className="px-3 py-3 font-medium">{d.nomorAgenda}</td>
                              <td className="px-3 py-3 text-muted-foreground">{d.perihal}</td>
                              <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(d.tenggatWaktu)}</td>
                              <td className={`px-3 py-3 whitespace-nowrap font-medium ${cd.isOverdue ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"}`}>{cd.text}</td>
                              <td className="px-3 py-3">
                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                                  {STATUS_LABELS[d.status]}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right"><Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)}>Buka</Button></td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}
