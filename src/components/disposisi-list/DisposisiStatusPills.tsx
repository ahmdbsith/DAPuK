import type { DisposisiStatus } from "@/types";

export type StatusFilter = "ALL" | DisposisiStatus;

export const STATUS_OPTIONS: { value: StatusFilter; label: string; shortLabel: string }[] = [
  { value: "ALL", label: "Semua Status", shortLabel: "Semua" },
  { value: "BELUM_DIBACA", label: "Belum Dibaca", shortLabel: "Belum Dibaca" },
  { value: "DIBACA", label: "Dibaca", shortLabel: "Dibaca" },
  { value: "PROSES", label: "Proses Tindak Lanjut", shortLabel: "Proses" },
  { value: "SELESAI_TEPAT", label: "Selesai (Tepat Waktu)", shortLabel: "Tepat Waktu" },
  { value: "SELESAI_TERLAMBAT", label: "Selesai (Melebihi Waktu)", shortLabel: "Melebihi Waktu" },
  { value: "BELUM_SELESAI", label: "Belum Selesai", shortLabel: "Belum Selesai" },
];

interface Props {
  value: StatusFilter;
  counts: Record<string, number>;
  onChange: (value: StatusFilter) => void;
}

export function DisposisiStatusPills({ value, counts, onChange }: Props) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2 lg:flex lg:flex-1 lg:flex-wrap">
      {STATUS_OPTIONS.map((opt) => {
        const active = value === opt.value;
        const count = counts[opt.value] ?? 0;
        const isAll = opt.value === "ALL";
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`flex min-h-[46px] gap-0.5 rounded-lg border px-2 py-1.5 text-left text-[10px] font-semibold leading-tight transition lg:min-h-10 lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs ${
              isAll
                ? "col-span-3 flex-row items-center justify-between lg:col-span-1"
                : "flex-col items-start justify-center"
            } ${
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <span className="lg:hidden">{opt.shortLabel}</span>
            <span className="hidden lg:inline">{opt.label}</span>
            <span
              className={`inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[9px] lg:h-5 lg:min-w-5 lg:text-[10px] ${
                active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
