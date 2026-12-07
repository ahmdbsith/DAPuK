import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PageLoader } from "@/components/shared/LoadingSpinner";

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
const PanduanPushPage = lazy(() => import("@/pages/PanduanPushPage").then((m) => ({ default: m.PanduanPushPage })));
const KontakPicPage = lazy(() => import("@/pages/KontakPicPage").then((m) => ({ default: m.KontakPicPage })));
const LaporanKeterlambatanPage = lazy(() => import("@/pages/LaporanKeterlambatanPage").then((m) => ({ default: m.LaporanKeterlambatanPage })));
const PrioritasDisposisiPage = lazy(() => import("@/pages/PrioritasDisposisiPage").then((m) => ({ default: m.PrioritasDisposisiPage })));
const MatriksBulananPage = lazy(() => import("@/pages/MatriksBulananPage").then((m) => ({ default: m.MatriksBulananPage })));
const BebanKerjaPicPage = lazy(() => import("@/pages/BebanKerjaPicPage").then((m) => ({ default: m.BebanKerjaPicPage })));
const RekapSuratKeluarPage = lazy(() => import("@/pages/RekapSuratKeluarPage").then((m) => ({ default: m.RekapSuratKeluarPage })));
const DetailPicPage = lazy(() => import("@/pages/DetailPicPage").then((m) => ({ default: m.DetailPicPage })));
const PusatLaporanPage = lazy(() => import("@/pages/PusatLaporanPage").then((m) => ({ default: m.PusatLaporanPage })));
const TentangSistemPage = lazy(() => import("@/pages/TentangSistemPage").then((m) => ({ default: m.TentangSistemPage })));

function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function GuestGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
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
          <Route path="/surat-masuk" element={<SuratMasukPage />} />
          <Route path="/surat-keluar" element={<SuratKeluarPage />} />
          <Route path="/rekap-surat-keluar" element={<RekapSuratKeluarPage />} />
          <Route path="/disposisi" element={<DisposisiListPage />} />
          <Route path="/disposisi/baru" element={<DisposisiFormPage />} />
          <Route path="/disposisi/:id" element={<DisposisiDetailPage />} />
          <Route path="/disposisi/:id/edit" element={<DisposisiFormPage />} />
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
          <Route path="/audit-trail" element={<AuditTrailPage />} />
          <Route path="/pengguna" element={<PenggunaPage />} />
          <Route path="/kontak-pic" element={<KontakPicPage />} />
          <Route path="/panduan" element={<PanduanPage />} />
          <Route path="/panduan-push" element={<PanduanPushPage />} />
          <Route path="/tentang" element={<TentangSistemPage />} />
          <Route path="/notifikasi" element={<NotifikasiPage />} />
          <Route path="/profil" element={<ProfilPage />} />
          <Route path="/riwayat-saya" element={<RiwayatSayaPage />} />
          <Route path="/diagnostik-notifikasi" element={<PusatNotifikasiPage />} />
          <Route path="/status-sistem" element={<StatusSistemPage />} />
          <Route path="/pengaturan" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
