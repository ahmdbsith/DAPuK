import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { RouteSkeleton } from "@/components/shared/RouteSkeleton";
import { Skeleton } from "@/components/shared/SkeletonLoaders";
import { useAuth } from "@/context/AuthContext";
import { SyncStatusBanner } from "@/components/shared/SyncStatusBanner";

function AppShellSkeleton({ collapsed }: { collapsed: boolean }) {
  const sidebarWidth = collapsed ? "w-[78px]" : "w-[272px]";

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background" role="status" aria-busy="true" aria-label="Memuat aplikasi">
      <aside className={`hidden h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex ${sidebarWidth}`}>
        <div className={`flex h-16 shrink-0 items-center border-b border-sidebar-border ${collapsed ? "justify-center px-2" : "gap-3 px-4"}`}>
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl bg-sidebar-foreground/10" />
          {!collapsed && (
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3 w-28 bg-sidebar-foreground/10" />
              <Skeleton className="h-2.5 w-32 bg-sidebar-foreground/10" />
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-5 overflow-hidden px-3 py-4" aria-label="Menu memuat">
          {[5, 2, 2].map((itemCount, groupIndex) => (
            <div key={groupIndex} className="space-y-2">
              {!collapsed && <Skeleton className="mb-3 ml-3 h-2.5 w-16 bg-sidebar-foreground/10" />}
              {Array.from({ length: itemCount }).map((_, itemIndex) => (
                <div
                  key={itemIndex}
                  className={`flex h-10 items-center rounded-lg px-3 ${collapsed ? "justify-center" : "gap-3"}`}
                >
                  <Skeleton className="h-5 w-5 shrink-0 rounded-md bg-sidebar-foreground/10" />
                  {!collapsed && (
                    <Skeleton
                      className={`h-3 bg-sidebar-foreground/10 ${itemIndex % 2 === 0 ? "w-28" : "w-20"}`}
                    />
                  )}
                </div>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className={`flex items-center gap-3 rounded-xl bg-sidebar-accent/40 p-2.5 ${collapsed ? "justify-center" : ""}`}>
            <Skeleton className="h-9 w-9 shrink-0 rounded-lg bg-sidebar-foreground/10" />
            {!collapsed && (
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-24 bg-sidebar-foreground/10" />
                <Skeleton className="h-2.5 w-16 bg-sidebar-foreground/10" />
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-lg md:hidden" />
            <Skeleton className="hidden h-10 w-10 rounded-xl sm:block" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="hidden h-2.5 w-56 md:block" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-10 w-10 rounded-xl sm:block" />
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-10 w-10 rounded-xl sm:w-28" />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain bg-muted/30 px-4 pb-8 pt-5 md:px-6 md:pt-6 lg:px-8">
          <RouteSkeleton />
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { profile, isLoading, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("dapuk_sidebar_collapsed") === "true");
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const theme = localStorage.getItem("theme") || localStorage.getItem("dapuk-theme");
    if (theme === "dark") document.documentElement.classList.add("dark");
    else if (theme === "light") document.documentElement.classList.remove("dark");
  }, []);

  useEffect(() => {
    localStorage.setItem("dapuk_sidebar_collapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (isLoading) {
    return <AppShellSkeleton collapsed={collapsed} />;
  }

  if (!profile) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-background p-6 text-center">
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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[120] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>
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

        <main
          id="main-content"
          tabIndex={-1}
          className="custom-scrollbar min-h-0 w-full flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain bg-muted/30 px-4 pb-8 pt-5 outline-none md:px-6 md:pt-6 lg:px-8"
        >
          <div key={location.pathname} className="min-w-0 animate-in fade-in slide-in-from-bottom-1 duration-300">
            <Suspense fallback={<RouteSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>

      </div>
    </div>
  );
}
