import { Eye, History, Pencil, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils/format";

export interface SuratKeluarRow {
  id: string;
  nomorKeluar: string;
  tanggal: string;
  perihal: string;
  kepada: string;
  status: "DRAFT" | "TERKIRIM";
}

interface Props {
  rows: SuratKeluarRow[];
  canManage: boolean;
  onPreview: (row: SuratKeluarRow) => void;
  onHistory: (row: SuratKeluarRow) => void;
  onEdit: (row: SuratKeluarRow) => void;
  onDelete: (id: string) => void;
}

export function SuratKeluarRegisterTable({ rows, canManage, onPreview, onHistory, onEdit, onDelete }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1120px] text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
            <th className="px-4 py-3">Nomor Keluar</th>
            <th className="px-4 py-3">Tanggal</th>
            <th className="px-4 py-3">Perihal</th>
            <th className="px-4 py-3">Kepada</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((d, index) => (
            <tr key={d.id} className="hover:bg-muted/30">
              <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold">{d.nomorKeluar}</td>
              <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(d.tanggal)}</td>
              <td className="min-w-[220px] px-4 py-3">{d.perihal}</td>
              <td className="px-4 py-3">{d.kepada}</td>
              <td className="px-4 py-3">
                <Badge variant={d.status === "TERKIRIM" ? "success" : "secondary"}>
                  {d.status === "TERKIRIM" ? "Terkirim" : "Draft"}
                </Badge>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex max-w-full flex-wrap justify-end gap-1.5 rounded-xl border border-border/70 bg-muted/30 p-1.5">
                  <Button size="sm" variant="outline" onClick={() => onPreview(d)} className="h-8 gap-1.5 px-2.5 text-xs">
                    <Eye className="h-3.5 w-3.5" /> Lihat
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onHistory(d)} className="h-8 gap-1.5 px-2.5 text-xs">
                    <History className="h-3.5 w-3.5" /> Riwayat
                  </Button>
                  {canManage && d.status === "DRAFT" && (
                    <Button size="sm" variant="outline" onClick={() => onEdit(d)} className="h-8 gap-1.5 px-2.5 text-xs">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => window.print()} className="h-8 gap-1.5 px-2.5 text-xs">
                    <Printer className="h-3.5 w-3.5" /> Cetak
                  </Button>
                  {canManage && (
                    <Button size="sm" variant="outline" onClick={() => onDelete(d.id)} aria-label={`Hapus ${d.nomorKeluar}`} className="h-8 gap-1.5 border-destructive/30 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
