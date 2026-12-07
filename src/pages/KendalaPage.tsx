import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, MessageSquareWarning, ShieldCheck } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { STATUS_BADGE_CLASSES, STATUS_LABELS, STATUS_DOT_CLASSES } from "@/constants";
import { formatDateTime } from "@/lib/utils/format";

type Filter = "ALL" | "WITH_KENDALA" | "WITH_INTERVENSI" | "NO_INTERVENSI";

export function KendalaPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { visibleDisposisi } = useDapuk();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [q, setQ] = useState("");
  const isPic = profile?.role === "PIC";

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return visibleDisposisi
      .filter((d) => d.kendala?.trim() || d.catatanPimpinan?.trim())
      .filter((d) => {
        const hasKendala = !!d.kendala?.trim();
        const hasIntervensi = !!d.catatanPimpinan?.trim();
        if (filter === "WITH_KENDALA") return hasKendala;
        if (filter === "WITH_INTERVENSI") return hasIntervensi;
        if (filter === "NO_INTERVENSI") return hasKendala && !hasIntervensi;
        return true;
      })
      .filter((d) => {
        if (!query) return true;
        const hay = `${d.nomorAgenda} ${d.perihal} ${d.picNama} ${d.kendala} ${d.catatanPimpinan}`.toLowerCase();
        return hay.includes(query);
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [visibleDisposisi, filter, q]);

  const totalKendala = visibleDisposisi.filter((d) => d.kendala?.trim()).length;
  const sudahIntervensi = visibleDisposisi.filter((d) => d.kendala?.trim() && d.catatanPimpinan?.trim()).length;
  const belumIntervensi = totalKendala - sudahIntervensi;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Monitoring"
        title="Kendala & Intervensi"
        description={isPic ? "Daftar kendala yang Anda laporkan pada disposisi." : "Pantau kendala dari PIC dan catat tindak lanjut/intervensi pimpinan."}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-amber-200 bg-amber-50/50"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Ada Kendala</p><p className="mt-1 text-3xl font-black text-amber-700">{totalKendala}</p></div><AlertTriangle className="h-8 w-8 text-amber-500" /></div></CardContent></Card>
        <Card className="border-emerald-200 bg-emerald-50/50"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Sudah Diintervensi</p><p className="mt-1 text-3xl font-black text-emerald-700">{sudahIntervensi}</p></div><ShieldCheck className="h-8 w-8 text-emerald-500" /></div></CardContent></Card>
        <Card className="border-red-200 bg-red-50/50"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-red-700">Belum Intervensi</p><p className="mt-1 text-3xl font-black text-red-700">{belumIntervensi}</p></div><MessageSquareWarning className="h-8 w-8 text-red-500" /></div></CardContent></Card>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle className="text-sm font-semibold">Daftar Kendala</CardTitle>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kendala/perihal/PIC..." className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30" />
              <Select value={filter} onChange={(v) => setFilter(v as Filter)} aria-label="Filter kendala" options={[
                { value: "ALL", label: "Semua" },
                { value: "WITH_KENDALA", label: "Ada kendala" },
                { value: "WITH_INTERVENSI", label: "Sudah ada intervensi" },
                { value: "NO_INTERVENSI", label: "Kendala belum diintervensi" },
              ]} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="p-6"><EmptyState icon={MessageSquareWarning} title="Tidak ada data kendala" description="Kendala yang dilaporkan PIC akan tampil di sini." /></div>
          ) : (
            <div className="divide-y divide-border/60">
              {rows.map((d) => (
                <div key={d.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">{d.nomorAgenda}</p>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                          {STATUS_LABELS[d.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-foreground">{d.perihal}</p>
                      <p className="mt-1 text-xs text-muted-foreground">PIC: {d.picNama} • Diperbarui: {formatDateTime(d.updatedAt)}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)}>Buka Disposisi</Button>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Kendala PIC</p>
                      <p className="mt-1 text-sm text-amber-950 whitespace-pre-wrap">{d.kendala?.trim() || "Tidak ada kendala."}</p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">Catatan/Intervensi Pimpinan</p>
                      <p className="mt-1 text-sm text-emerald-950 whitespace-pre-wrap">{d.catatanPimpinan?.trim() || "Belum ada intervensi."}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
