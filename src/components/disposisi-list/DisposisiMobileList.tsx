import { ChevronRight, Clock } from "lucide-react";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES, SIFAT_BADGE_CLASSES } from "@/constants";
import type { Disposisi } from "@/types";
import { formatDate, formatCountdown } from "@/lib/utils/format";

interface Props {
  items: Disposisi[];
  onOpen: (id: string) => void;
}

export function DisposisiMobileList({ items, onOpen }: Props) {
  return (
    <div className="space-y-3 p-3 lg:hidden">
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Tidak ada disposisi yang cocok.
        </div>
      ) : (
        items.map((d) => {
          const cd = formatCountdown(d.tenggatWaktu);
          return (
            <button
              key={d.id}
              onClick={() => onOpen(d.id)}
              className="w-full rounded-xl border border-border/60 bg-card p-4 text-left shadow-sm transition hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-muted-foreground">{d.nomorAgenda}</p>
                  <p className="mt-1 line-clamp-3 font-semibold text-foreground">{d.perihal}</p>
                </div>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                  {STATUS_LABELS[d.status]}
                </span>
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SIFAT_BADGE_CLASSES[d.sifat] || ""}`}>{d.sifat}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                <div><span className="block text-[10px] uppercase tracking-wide">PIC</span><span className="font-medium text-foreground/80">{d.picNama}</span></div>
                <div><span className="block text-[10px] uppercase tracking-wide">Tenggat</span><span className="font-medium text-foreground/80">{formatDate(d.tenggatWaktu, "dd MMM yyyy")}</span></div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-semibold text-foreground">{d.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className={`h-full rounded-full ${d.progress >= 100 ? "bg-emerald-500" : d.progress >= 50 ? "bg-sky-500" : "bg-amber-500"}`} style={{ width: `${d.progress}%` }} />
                </div>
              </div>
              <div className={`mt-3 inline-flex max-w-full items-start gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${cd.isOverdue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                <Clock className="mt-0.5 h-3 w-3 shrink-0" />
                <span className="line-clamp-2">{cd.text}</span>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
