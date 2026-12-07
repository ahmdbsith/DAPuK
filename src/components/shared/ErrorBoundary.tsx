import { Component, type ReactNode, type ErrorInfo } from "react";
import { AlertTriangle, RefreshCw, Copy, CheckCircle2, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  copied: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, copied: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, copied: false };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false, error: null, copied: false });

  private get errorMessage(): string {
    return this.state.error?.message || "Terjadi kesalahan yang tidak diketahui.";
  }

  private get errorDetails(): string {
    const err = this.state.error;
    if (!err) return "Unknown error";
    const parts = [
      `Pesan: ${err.message || "-"}`,
      `Nama: ${err.name || "-"}`,
      `Waktu: ${new Date().toLocaleString("id-ID")}`,
      `URL: ${typeof window !== "undefined" ? window.location.href : "-"}`,
      "",
      err.stack || "",
    ];
    return parts.join("\n").trim();
  }

  /** Error khas akibat service worker menyajikan aset versi lama (React ganda). */
  private get isStaleWorkerError(): boolean {
    const msg = this.errorMessage;
    return (
      /Invalid hook call/i.test(msg) ||
      /reading 'useContext'|reading "useContext"/.test(msg) ||
      /ReactCurrentDispatcher/i.test(msg)
    );
  }

  private get isChunkLoadError(): boolean {
    const msg = this.errorMessage;
    return (
      /Failed to fetch dynamically imported module/i.test(msg) ||
      /Importing a module script failed/i.test(msg) ||
      /ChunkLoadError/i.test(msg) ||
      /Loading chunk/i.test(msg) ||
      /error loading dynamically imported module/i.test(msg)
    );
  }

  private clearCachesAndReload = async () => {
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      await Promise.all(regs?.map((r) => r.unregister()) ?? []);
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {
      // abaikan — reload tetap dilakukan
    }
    window.location.reload();
  };

  private hardReload = () => {
    window.location.reload();
  };

  private goHome = () => {
    window.location.assign("/dashboard");
  };

  private copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(this.errorDetails);
      this.setState({ copied: true });
      window.setTimeout(() => this.setState({ copied: false }), 1800);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = this.errorDetails;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); this.setState({ copied: true }); window.setTimeout(() => this.setState({ copied: false }), 1800); } catch {}
      document.body.removeChild(ta);
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const isChunk = this.isChunkLoadError;
      const isStale = this.isStaleWorkerError;
      const title = isChunk ? "Gagal Memuat Halaman" : "Terjadi Kesalahan";
      const description = isChunk
        ? "Modul halaman gagal dimuat. Biasanya karena koneksi terputus sementara atau versi aplikasi baru saja diperbarui."
        : "Halaman ini mengalami masalah yang tidak terduga.";

      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-background p-4 text-foreground sm:p-6">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border px-5 py-5 sm:px-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">DAPuK</p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground">{title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 px-5 py-5 sm:px-6">
              {(isChunk || isStale) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-semibold">Saran perbaikan</p>
                  <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                    {isChunk
                      ? "Coba muat ulang halaman. Jika masih terjadi, bersihkan cache aplikasi lalu buka ulang."
                      : "Kemungkinan cache/service worker lama masih menyimpan aset versi sebelumnya. Bersihkan cache lalu muat ulang."}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border bg-muted/30">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Detail Error</p>
                  <Button variant="ghost" size="sm" onClick={this.copyDetails} className="h-8 gap-2 px-2.5 text-xs">
                    {this.state.copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {this.state.copied ? "Tersalin" : "Salin"}
                  </Button>
                </div>
                <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                  {this.errorMessage}
                </pre>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Button onClick={this.hardReload} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                  <RefreshCw className="h-4 w-4" /> Muat Ulang
                </Button>
                {(isChunk || isStale) && (
                  <Button variant="outline" onClick={this.clearCachesAndReload} className="gap-2">
                    <RotateCcw className="h-4 w-4" /> Bersihkan Cache & Muat Ulang
                  </Button>
                )}
                <Button variant="outline" onClick={this.reset} className="gap-2">
                  Coba Lagi
                </Button>
                <Button variant="ghost" onClick={this.goHome} className="gap-2">
                  <Home className="h-4 w-4" /> Ke Dashboard
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
