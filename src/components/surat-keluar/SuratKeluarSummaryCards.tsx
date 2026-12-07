import { Card, CardContent } from "@/components/ui/card";

interface Props {
  total: number;
  draft: number;
  terkirim: number;
}

export function SuratKeluarSummaryCards({ total, draft, terkirim }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total surat</p><p className="mt-1 text-2xl font-extrabold">{total}</p><p className="text-xs text-muted-foreground">Register aktif</p></CardContent></Card>
      <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Draft</p><p className="mt-1 text-2xl font-extrabold text-amber-600">{draft}</p><p className="text-xs text-muted-foreground">Menunggu penerbitan</p></CardContent></Card>
      <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Terkirim</p><p className="mt-1 text-2xl font-extrabold text-emerald-600">{terkirim}</p><p className="text-xs text-muted-foreground">Naskah telah diterbitkan</p></CardContent></Card>
    </div>
  );
}
