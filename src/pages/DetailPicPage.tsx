import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserCircle2, CheckCircle2, AlertTriangle, Clock, ArrowRight } from "lucide-react";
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
import { computeStats } from "@/context/DapukContext";

export function DetailPicPage() {
  const navigate = useNavigate();
  const { users, disposisi } = useDapuk();
  const pics = useMemo(() => sortUsersByHierarchy(users.filter((u) => u.role === "PIC")), [users]);
  const [picId, setPicId] = useState(pics[0]?.id || "");

  const selected = pics.find((p) => p.id === picId) || pics[0];
  const items = useMemo(() => disposisi.filter((d) => d.picId === selected?.id).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()), [disposisi, selected?.id]);
  const stats = useMemo(() => computeStats(items), [items]);
  const aktif = items.filter((d) => ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status));
  const overdue = aktif.filter((d) => new Date(d.tenggatWaktu).getTime() < Date.now() || d.status === "BELUM_SELESAI");

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Detail Kinerja PIC" description="Lihat profil singkat dan rincian disposisi per PIC." />
      <SectionCard title="Pilih PIC" description="Pilih PIC untuk melihat detail kinerja.">
        <div className="max-w-sm">
          <Select value={selected?.id || ""} onChange={setPicId} options={pics.map((p) => ({ value: p.id, label: `${p.nama} — ${p.jabatan || "PIC"}` }))} />
        </div>
      </SectionCard>

      {!selected ? <EmptyState icon={UserCircle2} title="Belum ada PIC" description="Tambahkan akun PIC terlebih dahulu." /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Total Disposisi" value={stats.total} icon={UserCircle2} tone="slate" />
            <StatCard label="Tertindak Lanjuti" value={stats.tertindakLanjuti} icon={CheckCircle2} tone="emerald" />
            <StatCard label="Tidak Tertindak Lanjuti" value={stats.tidakTertindakLanjuti} icon={Clock} tone="amber" />
            <StatCard label="Tepat Waktu" value={stats.tepatWaktu} icon={CheckCircle2} tone="emerald" />
            <StatCard label="Melebihi Waktu" value={stats.melebihiWaktu} icon={AlertTriangle} tone="red" />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <SectionCard title="Profil PIC" description="Informasi akun PIC.">
              <div className="space-y-2 text-sm">
                <div><p className="text-xs text-muted-foreground">Nama</p><p className="font-medium">{selected.nama}</p></div>
                <div><p className="text-xs text-muted-foreground">Jabatan</p><p className="font-medium">{selected.jabatan || "-"}</p></div>
                <div><p className="text-xs text-muted-foreground">Username</p><p className="font-medium">{selected.username || "-"}</p></div>
                <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium">{selected.email || "-"}</p></div>
                <div><p className="text-xs text-muted-foreground">Tugas aktif</p><p className="font-medium">{aktif.length}</p></div>
                <div><p className="text-xs text-muted-foreground">Overdue</p><p className="font-medium text-red-700 dark:text-red-300">{overdue.length}</p></div>
              </div>
            </SectionCard>

            <SectionCard title="Disposisi Terbaru PIC" description="Aktivitas disposisi terbaru untuk PIC ini." className="xl:col-span-2">
              {items.length === 0 ? <EmptyState title="Belum ada disposisi" description="PIC ini belum memiliki disposisi." /> : (
                <div className="space-y-3">
                  {items.slice(0, 8).map((d) => {
                    const cd = formatCountdown(d.tenggatWaktu);
                    return (
                      <div key={d.id} className="flex flex-col gap-3 rounded-xl border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{d.nomorAgenda}</p>
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />{STATUS_LABELS[d.status]}</span>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{d.perihal}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">Tenggat: {formatDateTime(d.tenggatWaktu)} • {cd.text}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)} className="gap-1">Buka <ArrowRight className="h-3.5 w-3.5" /></Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}
