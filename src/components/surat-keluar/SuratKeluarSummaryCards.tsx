import { Card, CardContent } from "@/components/ui/card";

interface Props {
  total: number;
  draft: number;
  terkirim: number;
}

export function SuratKeluarSummaryCards({ total, draft, terkirim }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <Card title="Register aktif">
        <CardContent className="p-2.5 sm:p-4">
          <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">Total surat</p>
          <p className="mt-1 text-xl font-extrabold leading-none text-foreground sm:mt-1.5 sm:text-2xl">{total}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Register aktif</p>
        </CardContent>
      </Card>
      <Card title="Menunggu penerbitan">
        <CardContent className="p-2.5 sm:p-4">
          <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">Draft</p>
          <p className="mt-1 text-xl font-extrabold leading-none text-amber-600 dark:text-amber-400 sm:mt-1.5 sm:text-2xl">{draft}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Menunggu penerbitan</p>
        </CardContent>
      </Card>
      <Card title="Naskah telah diterbitkan">
        <CardContent className="p-2.5 sm:p-4">
          <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">Terkirim</p>
          <p className="mt-1 text-xl font-extrabold leading-none text-emerald-600 dark:text-emerald-400 sm:mt-1.5 sm:text-2xl">{terkirim}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Naskah telah diterbitkan</p>
        </CardContent>
      </Card>
    </div>
  );
}
