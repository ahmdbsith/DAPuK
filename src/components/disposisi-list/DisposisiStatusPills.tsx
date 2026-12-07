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
    <div className="flex flex-wrap gap-2">
      {STATUS_OPTIONS.map((opt) => {
        const active = value === opt.value;
        const count = counts[opt.value] ?? 0;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              active
                ? "border-[#0f2a4a] bg-[#0f2a4a] text-white"
                : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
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
