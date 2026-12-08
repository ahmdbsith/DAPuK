import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileImage, ExternalLink, Search, FolderOpen } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils/format";
import { STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/constants";

export function ArsipBuktiPage() {
  const navigate = useNavigate();
  const { visibleDisposisi } = useDapuk();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return visibleDisposisi
      .filter((d) => !!d.buktiPelaporan?.name || !!d.buktiPelaporan?.dataUrl)
      .filter((d) => {
        if (!query) return true;
        const hay = `${d.nomorAgenda} ${d.perihal} ${d.picNama} ${d.buktiPelaporan?.name || ""}`.toLowerCase();
        return hay.includes(query);
      })
      .sort((a, b) => new Date(b.selesaiAt || b.updatedAt).getTime() - new Date(a.selesaiAt || a.updatedAt).getTime());
  }, [visibleDisposisi, q]);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Arsip" title="Arsip Bukti Pelaporan" description="Daftar bukti pelaporan disposisi yang telah diunggah oleh PIC." />

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><FolderOpen className="h-4 w-4 text-primary" /> Bukti Tersimpan</CardTitle>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari agenda/perihal/PIC..." className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 pl-9 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="p-6"><EmptyState icon={FileImage} title="Belum ada bukti pelaporan" description="Bukti akan muncul di sini setelah PIC mengunggah lampiran penyelesaian disposisi." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                    <th className="px-4 py-3">Agenda</th>
                    <th className="px-4 py-3">Perihal</th>
                    <th className="px-4 py-3">PIC</th>
                    <th className="px-4 py-3">Nama File</th>
                    <th className="px-4 py-3">Waktu Selesai</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d, index) => (
                    <tr key={d.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3 font-semibold text-foreground">{d.nomorAgenda}</td>
                      <td className="px-4 py-3 text-muted-foreground"><span className="line-clamp-2">{d.perihal}</span></td>
                      <td className="px-4 py-3 text-muted-foreground">{d.picNama}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileImage className="h-4 w-4 text-muted-foreground" />
                          <span className="truncate max-w-[220px]">{d.buktiPelaporan?.name || "-"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(d.selesaiAt || d.updatedAt)}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>{STATUS_LABELS[d.status]}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {d.buktiPelaporan?.dataUrl && <a href={d.buktiPelaporan.dataUrl} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-md border border-input px-2 text-xs font-medium hover:bg-muted"><ExternalLink className="h-3.5 w-3.5" />Buka</a>}
                          <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}`)}>Detail</Button>
                        </div>
                      </td>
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
