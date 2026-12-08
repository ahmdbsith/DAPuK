import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

function normalizeSyncMessage(message?: string): string {
  const raw = (message || "").trim();
  if (!raw) return "Perubahan belum tersinkron ke server.";
  const lower = raw.toLowerCase();
  if (lower.includes("requires an index") || lower.includes("failed-precondition")) {
    return "Database Firestore membutuhkan index. Jalankan deploy firestore indexes, lalu muat ulang aplikasi.";
  }
  if (lower.includes("missing or insufficient permissions") || lower.includes("permission-denied")) {
    return "Akses data ditolak oleh aturan keamanan. Pastikan akun aktif, peran benar, dan rules Firestore sudah dipublish.";
  }
  return raw;
}

export function SyncStatusBanner() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const onError = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setMessage((prev) => prev ?? normalizeSyncMessage(detail?.message));
    };
    window.addEventListener("dapuk-sync-error", onError);
    return () => window.removeEventListener("dapuk-sync-error", onError);
  }, []);
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-3 border-b border-amber-300/60 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Sinkronisasi server perlu perhatian</p>
        <p className="mt-0.5 break-words opacity-90">{message}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-amber-900 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-900/50" onClick={() => window.location.reload()}>
          <RefreshCw className="h-3 w-3" /> Muat ulang
        </Button>
        <button type="button" aria-label="Tutup pemberitahuan sinkronisasi" className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/50" onClick={() => setMessage(null)}>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
