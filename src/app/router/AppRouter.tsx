import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { Skeleton } from "@/components/shared/SkeletonLoaders";
import type { UserRole } from "@/types";

const DashboardPage = lazy(() => import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const DisposisiListPage = lazy(() => import("@/pages/DisposisiListPage").then((m) => ({ default: m.DisposisiListPage })));
const DisposisiDetailPage = lazy(() => import("@/pages/DisposisiDetailPage").then((m) => ({ default: m.DisposisiDetailPage })));
const DisposisiFormPage = lazy(() => import("@/pages/DisposisiFormPage").then((m) => ({ default: m.DisposisiFormPage })));
const PanduanPage = lazy(() => import("@/pages/PanduanPage").then((m) => ({ default: m.PanduanPage })));
const SettingsPage = lazy(() => import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const LaporanPage = lazy(() => import("@/pages/LaporanPage").then((m) => ({ default: m.LaporanPage })));
const AuditTrailPage = lazy(() => import("@/pages/AuditTrailPage").then((m) => ({ default: m.AuditTrailPage })));
const PenggunaPage = lazy(() => import("@/pages/PenggunaPage").then((m) => ({ default: m.PenggunaPage })));
const SuratMasukPage = lazy(() => import("@/pages/SuratMasukPage").then((m) => ({ default: m.SuratMasukPage })));
const SuratKeluarPage = lazy(() => import("@/pages/SuratKeluarPage").then((m) => ({ default: m.SuratKeluarPage })));

const NotifikasiPage = lazy(() => import("@/pages/NotifikasiPage").then((m) => ({ default: m.NotifikasiPage })));
const ProfilPage = lazy(() => import("@/pages/ProfilPage").then((m) => ({ default: m.ProfilPage })));
const MonitoringSlaPage = lazy(() => import("@/pages/MonitoringSlaPage").then((m) => ({ default: m.MonitoringSlaPage })));
const ArsipBuktiPage = lazy(() => import("@/pages/ArsipBuktiPage").then((m) => ({ default: m.ArsipBuktiPage })));
const RekapPicPage = lazy(() => import("@/pages/RekapPicPage").then((m) => ({ default: m.RekapPicPage })));
const KendalaPage = lazy(() => import("@/pages/KendalaPage").then((m) => ({ default: m.KendalaPage })));
const TemplateSuratPage = lazy(() => import("@/pages/TemplateSuratPage").then((m) => ({ default: m.TemplateSuratPage })));
const StatusSistemPage = lazy(() => import("@/pages/StatusSistemPage").then((m) => ({ default: m.StatusSistemPage })));
const LaporanBulananPage = lazy(() => import("@/pages/LaporanBulananPage").then((m) => ({ default: m.LaporanBulananPage })));
const PusatNotifikasiPage = lazy(() => import("@/pages/PusatNotifikasiPage").then((m) => ({ default: m.PusatNotifikasiPage })));
const PusatExportPage = lazy(() => import("@/pages/PusatExportPage").then((m) => ({ default: m.PusatExportPage })));
const KalenderTenggatPage = lazy(() => import("@/pages/KalenderTenggatPage").then((m) => ({ default: m.KalenderTenggatPage })));
const RiwayatSayaPage = lazy(() => import("@/pages/RiwayatSayaPage").then((m) => ({ default: m.RiwayatSayaPage })));
const KontakPicPage = lazy(() => import("@/pages/KontakPicPage").then((m) => ({ default: m.KontakPicPage })));
const LaporanKeterlambatanPage = lazy(() => import("@/pages/LaporanKeterlambatanPage").then((m) => ({ default: m.LaporanKeterlambatanPage })));
const PrioritasDisposisiPage = lazy(() => import("@/pages/PrioritasDisposisiPage").then((m) => ({ default: m.PrioritasDisposisiPage })));
const MatriksBulananPage = lazy(() => import("@/pages/MatriksBulananPage").then((m) => ({ default: m.MatriksBulananPage })));
const BebanKerjaPicPage = lazy(() => import("@/pages/BebanKerjaPicPage").then((m) => ({ default: m.BebanKerjaPicPage })));
const RekapSuratKeluarPage = lazy(() => import("@/pages/RekapSuratKeluarPage").then((m) => ({ default: m.RekapSuratKeluarPage })));
const DetailPicPage = lazy(() => import("@/pages/DetailPicPage").then((m) => ({ default: m.DetailPicPage })));
const PusatLaporanPage = lazy(() => import("@/pages/PusatLaporanPage").then((m) => ({ default: m.PusatLaporanPage })));

function LoginLoadingSkeleton() {
  return (
    <div className="flex h-dvh items-center justify-center overflow-hidden bg-background p-4 sm:p-6" role="status" aria-busy="true" aria-label="Memuat halaman login">
      <div className="grid w-full max-w-[980px] overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xl sm:rounded-[24px] md:min-h-[560px] md:grid-cols-[1.04fr_0.96fr]">
        <div className="flex flex-col justify-between bg-muted/40 px-6 py-6 sm:px-10 sm:py-10">
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-4 w-44" />
            </div>
          </div>
          <div className="my-10 hidden space-y-4 md:block">
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-4 w-full max-w-sm" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="mt-8 hidden grid-cols-2 gap-3 md:grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/60 p-3">
                <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center bg-card px-5 py-8 sm:px-10 md:px-12">
          <div className="mx-auto w-full max-w-sm space-y-6">
            <div className="space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-7 w-56 max-w-full" />
              <Skeleton className="h-4 w-full max-w-xs" />
            </div>
            <div className="space-y-5">
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton className="mx-auto h-3 w-36" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <AppLayout />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function RoleGuard({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { profile, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (!profile || !allowedRoles.includes(profile.role)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function GuestGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoginLoadingSkeleton />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestGuard>
              <LoginPage />
            </GuestGuard>
          }
        />

        <Route element={<ProtectedLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/disposisi" element={<DisposisiListPage />} />
          <Route path="/disposisi/:id" element={<DisposisiDetailPage />} />
          <Route path="/panduan" element={<PanduanPage />} />
          <Route path="/notifikasi" element={<NotifikasiPage />} />
          <Route path="/profil" element={<ProfilPage />} />
          <Route path="/riwayat-saya" element={<RiwayatSayaPage />} />

          <Route element={<RoleGuard allowedRoles={["ADMIN", "PIMPINAN"]} />}>
            <Route path="/disposisi/baru" element={<DisposisiFormPage />} />
          </Route>
          <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
            <Route path="/disposisi/:id/edit" element={<DisposisiFormPage />} />
            <Route path="/surat-masuk" element={<SuratMasukPage />} />
            <Route path="/surat-keluar" element={<SuratKeluarPage />} />
            <Route path="/rekap-surat-keluar" element={<RekapSuratKeluarPage />} />
            <Route path="/pusat-laporan" element={<PusatLaporanPage />} />
            <Route path="/laporan" element={<LaporanPage />} />
            <Route path="/laporan-bulanan" element={<LaporanBulananPage />} />
            <Route path="/laporan-keterlambatan" element={<LaporanKeterlambatanPage />} />
            <Route path="/matriks-bulanan" element={<MatriksBulananPage />} />
            <Route path="/pusat-export" element={<PusatExportPage />} />
            <Route path="/monitoring-sla" element={<MonitoringSlaPage />} />
            <Route path="/kalender-tenggat" element={<KalenderTenggatPage />} />
            <Route path="/prioritas" element={<PrioritasDisposisiPage />} />
            <Route path="/beban-kerja-pic" element={<BebanKerjaPicPage />} />
            <Route path="/arsip-bukti" element={<ArsipBuktiPage />} />
            <Route path="/rekap-pic" element={<RekapPicPage />} />
            <Route path="/detail-pic" element={<DetailPicPage />} />
            <Route path="/kendala" element={<KendalaPage />} />
            <Route path="/template-surat" element={<TemplateSuratPage />} />
            <Route path="/pengguna" element={<PenggunaPage />} />
            <Route path="/kontak-pic" element={<KontakPicPage />} />
            <Route path="/diagnostik-notifikasi" element={<PusatNotifikasiPage />} />
            <Route path="/status-sistem" element={<StatusSistemPage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
          </Route>
          <Route element={<RoleGuard allowedRoles={["ADMIN", "PIMPINAN"]} />}>
            <Route path="/audit-trail" element={<AuditTrailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
