import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { RouteSkeleton } from "@/components/shared/RouteSkeleton";
import { useAuth } from "@/context/AuthContext";
import { SyncStatusBanner } from "@/components/shared/SyncStatusBanner";

export function AppLayout() {
  const { profile, isLoading, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("dapuk_sidebar_collapsed") === "true");
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const theme = localStorage.getItem("dapuk-theme");
    if (theme === "dark") document.documentElement.classList.add("dark");
  }, []);

  useEffect(() => {
    localStorage.setItem("dapuk_sidebar_collapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1121]">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10 ring-1 ring-amber-400/30">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          </div>
          <p className="mt-4 text-sm font-medium text-slate-300">Memuat DAPuK...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <span className="text-2xl font-black">D</span>
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground">Sesi berakhir</h1>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">Silakan masuk kembali untuk melanjutkan.</p>
        </div>
        <button onClick={() => void logout()} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          Kembali ke Login
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      <div className="hidden h-full shrink-0 md:block">
        <Sidebar role={profile.role} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      <div className="relative flex h-full flex-1 flex-col overflow-hidden border-l border-border/40 bg-background">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" hideClose className="w-[272px] border-r-0 bg-sidebar p-0">
            <Sidebar role={profile.role} collapsed={false} onToggle={() => setMobileOpen(false)} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <Topbar onMobileMenuToggle={() => setMobileOpen(true)} />
        <SyncStatusBanner />

        <main className="custom-scrollbar w-full flex-1 overflow-y-auto px-3 pb-6 pt-3 md:px-5 md:pt-4 lg:px-6">
          <div key={location.pathname} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <Suspense fallback={<RouteSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>

      </div>
    </div>
  );
}
