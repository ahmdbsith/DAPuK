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

// ─── Detail (mengikuti grid 2/3 info + 1/3 timeline) ────────────────────────

export function DetailSkeleton() {
  return (
    <div className="animate-in fade-in grid gap-4 duration-300 lg:grid-cols-3">
      <div className="space-y-4 rounded-2xl border border-border/50 bg-card p-5 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
        <Skeleton className="h-px w-full" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-lg" />
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
        <Skeleton className="h-4 w-32" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-2.5 w-2.5 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Daftar kartu (untuk template, kategori, dll.) ───────────────────────────

export function CardGridSkeleton({ count = 6, height = "h-36" }: { count?: number; height?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn("rounded-2xl border border-border/50 bg-card p-4 shadow-sm", height)}>
          <div className="flex items-start gap-2.5">
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Timeline riwayat ───────────────────────────────────────────────────────

export function TimelineSkeleton({ items = 4 }: { items?: number }) {
  return (
    <div className="space-y-4 py-2">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <Skeleton className="h-2.5 w-2.5 rounded-full" />
            {i < items - 1 && <Skeleton className="mt-1 w-px flex-1" />}
          </div>
          <div className="mb-3 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Kepala halaman (mengikuti PageHeader: judul + deskripsi + aksi) ──────────

export function PageHeaderSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-6 w-44 rounded-lg" />
        <Skeleton className="h-3.5 w-64" />
      </div>
      {action && (
        <div className="flex shrink-0 items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      )}
    </div>
  );
}

// ─── Tab (mengikuti TabsList) ────────────────────────────────────────────────

export function TabsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-muted p-1">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-28 rounded-lg" />
      ))}
    </div>
  );
}

// ─── Baris filter / pencarian di atas tabel ──────────────────────────────────

export function FilterBarSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: fields }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

// ─── Tanda tangan (canvas pad) ──────────────────────────────────────────────

export function SignaturePadSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-32 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
    </div>
  );
}

// ─── Halaman penuh ───────────────────────────────────────────────────────────

export function PageSkeleton() {
  return (
    <div className="animate-in fade-in space-y-6 duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 rounded-lg" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
      <StatsSkeleton count={3} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm lg:col-span-2">
          <ChartSkeleton />
        </div>
        <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
          <PieChartSkeleton />
        </div>
      </div>
    </div>
  );
}
