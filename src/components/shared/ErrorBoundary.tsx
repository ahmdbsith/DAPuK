import { Component, type ReactNode, type ErrorInfo } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const details =
        import.meta.env.DEV && this.state.error
          ? `${this.state.error.message}\n${this.state.error.stack?.slice(0, 800) ?? ""}`
          : "";

      return (
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-7 w-7 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Terjadi Kesalahan</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Halaman ini mengalami masalah yang tidak terduga.
            </p>
            {details && (
              <pre className="mt-3 max-h-64 max-w-md overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-left text-[11px] leading-relaxed text-muted-foreground">
                {details}
              </pre>
            )}
            {this.isStaleWorkerError && (
              <div className="mx-auto mt-3 max-w-md rounded-lg border border-warning/40 bg-warning/10 p-3 text-left text-xs text-yellow-700 dark:text-yellow-400">
                Penyebabnya kemungkinan <strong>service worker lama</strong> yang masih
                menyajikan versi aset sebelumnya. Klik “Bersihkan Cache &amp; Muat Ulang”.
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {this.isStaleWorkerError && (
              <Button variant="outline" onClick={this.clearCachesAndReload}>
                <RefreshCw className="mr-2 h-4 w-4" /> Bersihkan Cache &amp; Muat Ulang
              </Button>
            )}
            <Button onClick={this.reset}>Coba Lagi</Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }

  /** Error khas akibat service worker menyajikan aset versi lama (React ganda). */
  private get isStaleWorkerError(): boolean {
    const msg = this.state.error?.message ?? "";
    return (
      /Invalid hook call/i.test(msg) ||
      /reading 'useContext'|reading "useContext"/.test(msg) ||
      /ReactCurrentDispatcher/i.test(msg)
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
    window.location.replace("/");
  };
}
