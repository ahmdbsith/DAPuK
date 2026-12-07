import { cn } from "@/lib/utils/cn";

interface SkeletonProps {
  className?: string;
  /** Gaya inline, mis. opacity bergradasi pada baris tabel */
  style?: React.CSSProperties;
}

/** Skeleton dasar. */
export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      style={style}
      className={cn("animate-pulse rounded-md bg-muted-foreground/10", className)}
    />
  );
}

// ─── Kartu statistik (mengikuti StatsCard: label + angka + ikon kanan) ────────

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
      </div>
    </div>
  );
}

export function StatsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

// ─── Tabel (mengikuti DataTable: header + baris) ─────────────────────────────

interface TableSkeletonProps {
  rows?: number;
  /** Jumlah kolom agar lebar baris sesuai tabel sebenarnya */
  columns?: number;
  /** Baris pertama dibuat "lebih penuh" seperti baris pertama yang berisi data */
  className?: string;
}

export function TableSkeleton({ rows = 5, columns = 5, className }: TableSkeletonProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm">
        {/* header */}
        <div className="flex items-center gap-4 border-b border-border/60 bg-muted/40 px-4 py-3">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton
              key={i}
              className={cn("h-3", i === 0 ? "w-24" : i === columns - 1 ? "w-16" : "flex-1")}
            />
          ))}
        </div>
        {/* body */}
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="flex items-center gap-4 border-b border-border/40 px-4 py-3 last:border-0"
          >
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton
                key={c}
                className={cn(
                  "h-3.5",
                  c === 0
                    ? "w-28"
                    : c === columns - 1
                      ? "h-5 w-20 rounded-full"
                      : "flex-1",
                )}
                style={{ opacity: 1 - r * 0.12 }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Grafik (mengikuti tinggi card chart 288px) ───────────────────────────────

export function ChartSkeleton({ height = "h-72", legend = true }: { height?: string; legend?: boolean }) {
  return (
    <div className={cn("flex flex-col justify-end gap-3", height)}>
      {legend && (
        <div className="flex items-center justify-end gap-4">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
        </div>
      )}
      <div className="flex flex-1 items-end gap-2">
        {[45, 70, 55, 85, 60, 75, 50].map((h, i) => (
          <div
            key={i}
            className="flex-1 animate-pulse rounded-t-md bg-muted-foreground/10"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function PieChartSkeleton({ height = "h-72" }: { height?: string }) {
  return (
    <div className={cn("flex items-center justify-center", height)}>
      <div className="relative flex h-40 w-40 items-center justify-center">
        <div className="absolute inset-0 animate-pulse rounded-full border-[22px] border-muted-foreground/10" />
        <div className="absolute inset-0 animate-pulse rounded-full border-[22px] border-transparent border-t-muted-foreground/10 border-r-muted-foreground/10" />
        <Skeleton className="h-14 w-14 rounded-full" />
      </div>
    </div>
  );
}
