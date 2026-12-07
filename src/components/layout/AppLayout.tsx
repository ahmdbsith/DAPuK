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
    const sidebarW = collapsed ? "md:w-[72px]" : "md:w-[272px]";
    return (
      <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
        {/* Sidebar skeleton */}
        <div className={`hidden h-full shrink-0 border-r border-border/60 bg-card md:flex md:flex-col ${sidebarW}`}>
          <div className="flex h-16 items-center gap-3 border-b border-border/60 px-4">
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-muted" />
            {!collapsed && (
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                <div className="h-2.5 w-28 animate-pulse rounded bg-muted" />
              </div>
            )}
          </div>
          <div className="flex-1 space-y-4 px-3 py-4">
            {[1, 2, 3].map((group) => (
              <div key={group} className="space-y-2">
                {!collapsed && <div className="h-2.5 w-16 animate-pulse rounded bg-muted/80 px-2" />}
                {[1, 2, 3].slice(0, group === 1 ? 3 : 2).map((i) => (
                  <div key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${collapsed ? "justify-center" : ""}`}>
                    <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-muted" />
                    {!collapsed && <div className="h-3 w-full max-w-[120px] animate-pulse rounded bg-muted" />}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="border-t border-border/60 p-3">
            <div className={`flex items-center gap-3 rounded-xl px-2 py-2 ${collapsed ? "justify-center" : ""}`}>
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-muted" />
              {!collapsed && (
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-2.5 w-16 animate-pulse rounded bg-muted" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main skeleton */}
        <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
          {/* Topbar skeleton */}
          <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-9 w-9 animate-pulse rounded-lg bg-muted md:hidden" />
              <div className="hidden h-10 w-10 animate-pulse rounded-xl bg-muted sm:block" />
              <div className="space-y-2">
                <div className="h-4 w-36 animate-pulse rounded bg-muted" />
                <div className="hidden h-2.5 w-56 animate-pulse rounded bg-muted md:block" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
              <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
              <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
              <div className="h-10 w-28 animate-pulse rounded-xl bg-muted" />
            </div>
          </div>

          {/* Content skeleton */}
          <div className="flex-1 overflow-hidden px-3 pb-6 pt-4 md:px-5 lg:px-6">
            <div className="space-y-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-3 w-20 rounded bg-muted" />
                <div className="h-7 w-56 rounded bg-muted" />
                <div className="h-4 w-full max-w-md rounded bg-muted" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1,2,3,4].map((i) => <div key={i} className="h-28 rounded-2xl border border-border/60 bg-muted/40" />)}
              </div>
              <div className="grid gap-4 xl:grid-cols-3">
                <div className="h-72 rounded-2xl border border-border/60 bg-muted/40 xl:col-span-2" />
                <div className="h-72 rounded-2xl border border-border/60 bg-muted/40" />
              </div>
            </div>
          </div>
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
          className="custom-scrollbar w-full flex-1 overflow-y-auto overflow-x-hidden px-3 pb-6 pt-3 outline-none md:px-5 md:pt-4 lg:px-6"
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
