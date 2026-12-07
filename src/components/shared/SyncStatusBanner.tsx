import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SyncStatusBanner() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const onError = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setMessage(detail?.message || "Perubahan belum tersinkron ke server.");
    };
    window.addEventListener("dapuk-sync-error", onError);
    return () => window.removeEventListener("dapuk-sync-error", onError);
  }, []);
  if (!message) return null;
  return <div role="alert" className="flex items-start gap-3 border-b border-amber-300/60 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div className="min-w-0 flex-1"><p className="font-bold">Sinkronisasi server perlu perhatian</p><p className="mt-0.5 truncate opacity-90">{message}</p></div><Button variant="ghost" size="sm" className="h-7 shrink-0 gap-1 text-xs text-amber-900 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-900/50" onClick={() => window.location.reload()}><RefreshCw className="h-3 w-3" /> Muat ulang</Button></div>;
}
