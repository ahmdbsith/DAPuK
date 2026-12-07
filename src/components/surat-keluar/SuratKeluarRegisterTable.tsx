import { Trash2 } from "lucide-react";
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
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Nomor Keluar</th>
            <th className="px-4 py-3">Tanggal</th>
            <th className="px-4 py-3">Perihal</th>
            <th className="px-4 py-3">Kepada</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((d) => (
            <tr key={d.id} className="hover:bg-muted/30">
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
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => onPreview(d)}>Lihat</Button>
                  <Button size="sm" variant="ghost" onClick={() => onHistory(d)}>Riwayat</Button>
                  {canManage && d.status === "DRAFT" && <Button size="sm" variant="ghost" onClick={() => onEdit(d)}>Edit</Button>}
                  <Button size="sm" variant="ghost" onClick={() => window.print()}>Cetak</Button>
                  {canManage && <Button size="sm" variant="ghost" onClick={() => onDelete(d.id)} aria-label={`Hapus ${d.nomorKeluar}`} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
