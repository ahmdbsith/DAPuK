import { useLocation } from "react-router-dom";
import { Skeleton, StatsSkeleton, TableSkeleton, ChartSkeleton, PieChartSkeleton } from "./SkeletonLoaders";

/**
 * Skeleton loading per menu DAPuK.
 * Dibuat menyesuaikan struktur layout halaman asli (ukuran, grid, jarak)
 * agar tidak terjadi layout shift saat data/halaman dimuat.
 * Mendukung light/dark mode lewat token warna (bg-muted/border-border/bg-card).
 */

function PageTitle({ withActions = true, wide = "max-w-xl" }: { withActions?: boolean; wide?: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-64 sm:w-80" />
        <Skeleton className={`h-4 w-full ${wide}`} />
      </div>
      {withActions && (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-28 rounded-lg" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
      )}
    </div>
  );
}

function CardShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border/60 bg-card shadow-sm ${className}`}>{children}</div>;
}

function CardHeaderBlock({ titleW = "w-40", desc = false }: { titleW?: string; desc?: boolean }) {
  return (
    <div className="border-b border-border/50 px-5 py-4">
      <Skeleton className={`h-4 ${titleW}`} />
      {desc && <Skeleton className="mt-2 h-3 w-64 max-w-full" />}
    </div>
  );
}

function FilterRow({ cols = 4 }: { cols?: number }) {
  const grid = cols === 3 ? "lg:grid-cols-3" : cols === 2 ? "lg:grid-cols-2" : "lg:grid-cols-4";
  return (
    <div className={`grid gap-2 sm:grid-cols-2 ${grid}`}>
      {Array.from({ length: cols }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* hero */}
      <div className="relative overflow-hidden rounded-2xl border border-[#163a63]/20 bg-gradient-to-r from-[#0f2a4a] via-[#163a63] to-[#1e4d7b] p-5 shadow-lg sm:p-6">
        <div className="space-y-3">
          <Skeleton className="h-3 w-44 bg-white/15" />
          <Skeleton className="h-9 w-72 max-w-full bg-white/15 sm:h-10" />
          <Skeleton className="h-4 w-full max-w-2xl bg-white/10" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-7 w-28 rounded-full bg-white/10" />
            <Skeleton className="h-7 w-28 rounded-full bg-white/10" />
          </div>
        </div>
      </div>

      {/* 5 stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <CardShell key={i} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-14" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-10 w-10 rounded-xl" />
            </div>
          </CardShell>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <CardShell className="p-5">
          <Skeleton className="h-4 w-40" />
          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between"><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-10" /></div>
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between"><Skeleton className="h-3 w-36" /><Skeleton className="h-3 w-10" /></div>
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          </div>
        </CardShell>
        <CardShell className="p-5 lg:col-span-2">
          <Skeleton className="h-4 w-44" />
          <div className="mt-4"><ChartSkeleton /></div>
        </CardShell>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <CardShell className="p-5">
          <Skeleton className="h-4 w-32" />
          <div className="mt-4"><PieChartSkeleton /></div>
        </CardShell>
        <CardShell className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-52" /></div>
            <Skeleton className="h-8 w-24 rounded-md" />
          </div>
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl border border-border/60 p-3">
                <Skeleton className="mt-1 h-2.5 w-2.5 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-1.5 w-full rounded-full" />
                </div>
                <Skeleton className="h-7 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </CardShell>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((k) => (
          <CardShell key={k} className="p-5">
            <Skeleton className="h-4 w-36" />
            <div className="mt-4 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-full max-w-sm" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </CardShell>
        ))}
      </div>
    </div>
  );
}

function DisposisiListSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle />
      <CardShell>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-2 lg:grid-cols-4">
            <Skeleton className="h-10 w-full rounded-lg lg:col-span-2" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)}
          </div>
        </div>
      </CardShell>
      <CardShell className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-7 gap-4 border-b border-border/60 bg-muted/40 px-4 py-3">
              {["w-16","w-28","w-full","w-28","w-24","w-20","w-20"].map((w,i)=><Skeleton key={i} className={`h-3 ${w}`} />)}
            </div>
            {Array.from({ length: 7 }).map((_, r) => (
              <div key={r} className="grid grid-cols-7 items-center gap-4 border-b border-border/40 px-4 py-4 last:border-0">
                <Skeleton className="h-4 w-16" />
                <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-2/3" /></div>
                <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-3/4" /></div>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-8 rounded-md ml-auto" />
              </div>
            ))}
          </div>
        </div>
      </CardShell>
    </div>
  );
}

function DisposisiDetailSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <CardShell className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-7 w-28 rounded-full" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-4 w-full" /></div>
              ))}
            </div>
            <Skeleton className="h-24 w-full rounded-xl" />
          </CardShell>
          <CardShell className="p-5 space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </CardShell>
        </div>
        <div className="space-y-5">
          <CardShell className="p-5 space-y-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3 w-full rounded-full" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </CardShell>
          <CardShell className="p-5 space-y-3">
            <Skeleton className="h-5 w-28" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3"><Skeleton className="h-8 w-8 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-24" /></div></div>
            ))}
          </CardShell>
        </div>
      </div>
    </div>
  );
}

function DisposisiFormSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <CardShell>
            <CardHeaderBlock titleW="w-52" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full rounded-lg" /></div>
              ))}
            </div>
          </CardShell>
          <CardShell>
            <CardHeaderBlock titleW="w-36" />
            <div className="space-y-4 p-5">
              <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-24 w-full rounded-lg" /></div>
              <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full rounded-lg" /></div>
            </div>
          </CardShell>
          <CardShell>
            <CardHeaderBlock titleW="w-44" />
            <div className="space-y-4 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-10 w-full rounded-lg" /></div>
              ))}
            </div>
          </CardShell>
        </div>
        <div className="space-y-5">
          <CardShell className="p-5 space-y-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </CardShell>
          <CardShell className="p-5 space-y-3">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </CardShell>
        </div>
      </div>
    </div>
  );
}

function SimpleTablePageSkeleton({ cols = 5, rows = 7, actions = 2 }: { cols?: number; rows?: number; actions?: number }) {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle withActions={actions > 0} />
      <CardShell className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
        </div>
      </CardShell>
      <CardShell className="overflow-hidden">
        <TableSkeleton rows={rows} columns={cols} />
      </CardShell>
    </div>
  );
}

function LaporanSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle />
      <CardShell className="p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-10 w-full rounded-lg" /></div>)}
        </div>
      </CardShell>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <CardShell key={i} className="p-4"><Skeleton className="h-3 w-24" /><Skeleton className="mt-2 h-8 w-14" /></CardShell>
        ))}
      </div>
      <CardShell className="overflow-hidden">
        <CardHeaderBlock titleW="w-40" />
        <TableSkeleton rows={6} columns={7} />
      </CardShell>
    </div>
  );
}

function NotifikasiSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <CardShell key={i} className="p-4"><Skeleton className="h-3 w-24" /><Skeleton className="mt-2 h-8 w-12" /></CardShell>)}
      </div>
      <CardShell>
        <div className="border-b border-border/50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Skeleton className="h-5 w-40" />
            <div className="grid gap-2 sm:grid-cols-3">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
        </div>
        <div className="divide-y divide-border/60">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 p-4">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-5 w-14 rounded-full" /></div>
                <Skeleton className="h-4 w-full max-w-2xl" />
                <Skeleton className="h-3 w-40" />
              </div>
              <div className="hidden gap-2 sm:flex"><Skeleton className="h-8 w-16 rounded-md" /><Skeleton className="h-8 w-8 rounded-md" /></div>
            </div>
          ))}
        </div>
      </CardShell>
    </div>
  );
}

function PengaturanSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle withActions={false} />
      <div className="grid gap-5 lg:grid-cols-2">
        {[0,1].map((k) => (
          <CardShell key={k}>
            <CardHeaderBlock titleW="w-36" />
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            </div>
          </CardShell>
        ))}
      </div>
      <CardShell>
        <CardHeaderBlock titleW="w-52" desc />
        <div className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-44 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-10 w-48 rounded-lg" />
          </div>
        </div>
      </CardShell>
    </div>
  );
}

function ProfilSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle withActions={false} />
      <div className="grid gap-5 lg:grid-cols-3">
        <CardShell className="p-6 lg:col-span-1">
          <div className="flex flex-col items-center">
            <Skeleton className="h-24 w-24 rounded-2xl" />
            <Skeleton className="mt-4 h-6 w-40" />
            <Skeleton className="mt-2 h-4 w-32" />
            <Skeleton className="mt-3 h-6 w-24 rounded-full" />
          </div>
        </CardShell>
        <CardShell className="lg:col-span-2">
          <CardHeaderBlock titleW="w-28" />
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl border border-border/60 p-3">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <div className="space-y-2 flex-1"><Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-full max-w-[180px]" /></div>
              </div>
            ))}
          </div>
        </CardShell>
      </div>
    </div>
  );
}

function PanduanSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle withActions={false} />
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardShell key={i} className="p-5 space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </CardShell>
        ))}
      </div>
    </div>
  );
}

function GenericSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <PageTitle />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <CardShell key={i} className="p-4"><Skeleton className="h-3 w-24" /><Skeleton className="mt-2 h-8 w-14" /></CardShell>)}
      </div>
      <CardShell className="overflow-hidden"><TableSkeleton rows={6} columns={5} /></CardShell>
    </div>
  );
}

export function RouteSkeleton() {
  const { pathname } = useLocation();

  if (pathname === "/dashboard" || pathname === "/") return <DashboardSkeleton />;

  if (pathname.startsWith("/disposisi/baru") || /\/disposisi\/[^/]+\/edit$/.test(pathname)) return <DisposisiFormSkeleton />;
  if (/^\/disposisi\/[^/]+$/.test(pathname) && !pathname.endsWith("/baru")) return <DisposisiDetailSkeleton />;
  if (pathname === "/disposisi") return <DisposisiListSkeleton />;

  if (pathname === "/surat-masuk") return <SimpleTablePageSkeleton cols={5} rows={7} actions={2} />;
  if (pathname === "/surat-keluar") return <SimpleTablePageSkeleton cols={6} rows={7} actions={2} />;
  if (pathname === "/pusat-laporan") return <LaporanSkeleton />;
  if (pathname === "/laporan") return <LaporanSkeleton />;
  if (pathname === "/laporan-bulanan") return <LaporanSkeleton />;
  if (pathname === "/laporan-keterlambatan") return <LaporanSkeleton />;
  if (pathname === "/pusat-export") return <LaporanSkeleton />;
  if (pathname === "/monitoring-sla") return <LaporanSkeleton />;
  if (pathname === "/kalender-tenggat") return <LaporanSkeleton />;
  if (pathname === "/prioritas") return <SimpleTablePageSkeleton cols={4} rows={6} actions={1} />;
  if (pathname === "/beban-kerja-pic") return <SimpleTablePageSkeleton cols={6} rows={6} actions={1} />;
  if (pathname === "/arsip-bukti") return <SimpleTablePageSkeleton cols={7} rows={7} actions={1} />;
  if (pathname === "/rekap-pic") return <LaporanSkeleton />;
  if (pathname === "/detail-pic") return <LaporanSkeleton />;
  if (pathname === "/matriks-bulanan") return <LaporanSkeleton />;
  if (pathname === "/kendala") return <SimpleTablePageSkeleton cols={4} rows={6} actions={1} />;
  if (pathname === "/template-surat") return <SimpleTablePageSkeleton cols={4} rows={5} actions={1} />;
  if (pathname === "/audit-trail") return <SimpleTablePageSkeleton cols={5} rows={8} actions={1} />;
  if (pathname === "/pengguna") return <SimpleTablePageSkeleton cols={6} rows={7} actions={1} />;
  if (pathname === "/notifikasi") return <NotifikasiSkeleton />;
  if (pathname === "/diagnostik-notifikasi") return <PengaturanSkeleton />;
  if (pathname === "/status-sistem") return <PengaturanSkeleton />;
  if (pathname === "/pengaturan") return <PengaturanSkeleton />;
  if (pathname === "/profil") return <ProfilSkeleton />;
  if (pathname === "/panduan") return <PanduanSkeleton />;
  if (pathname === "/panduan-push") return <PanduanSkeleton />;
  if (pathname === "/tentang") return <PanduanSkeleton />;

  return <GenericSkeleton />;
}
