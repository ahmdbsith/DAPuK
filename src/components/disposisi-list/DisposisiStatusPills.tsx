import type { DisposisiStatus } from "@/types";

export type StatusFilter = "ALL" | DisposisiStatus;

export const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "BELUM_DIBACA", label: "Belum Dibaca" },
  { value: "DIBACA", label: "Dibaca" },
  { value: "PROSES", label: "Proses Tindak Lanjut" },
  { value: "SELESAI_TEPAT", label: "Selesai (Tepat Waktu)" },
  { value: "SELESAI_TERLAMBAT", label: "Selesai (Melebihi Waktu)" },
  { value: "BELUM_SELESAI", label: "Belum Selesai" },
];

interface Props {
  value: StatusFilter;
  counts: Record<string, number>;
  onChange: (value: StatusFilter) => void;
}

export function DisposisiStatusPills({ value, counts, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-1 lg:flex-wrap">
      {STATUS_OPTIONS.map((opt) => {
        const active = value === opt.value;
        const count = counts[opt.value] ?? 0;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`inline-flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            {opt.label}
            <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] ${active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
