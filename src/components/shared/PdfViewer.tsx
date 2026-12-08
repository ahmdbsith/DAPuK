import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FileWarning, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface PdfViewerProps { url: string; title?: string; className?: string; style?: CSSProperties; }

/** PDF renderer mandiri berbasis PDF.js; tidak bergantung pada viewer browser. */
export function PdfViewer({ url, title = "Dokumen PDF", className, style }: PdfViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let disposed = false;
    const render = async () => {
      setState("loading"); setError("");
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const pdf = await pdfjs.getDocument({ url, useWorkerFetch: true, isEvalSupported: false, disableAutoFetch: false, disableStream: false }).promise;
        if (disposed || !hostRef.current) return;
        setPageCount(pdf.numPages);
        hostRef.current.replaceChildren();
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const base = page.getViewport({ scale: 1 });
          const width = Math.min(hostRef.current.clientWidth - 24, 920);
          const viewport = page.getViewport({ scale: Math.max(0.7, width / base.width) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width * devicePixelRatio);
          canvas.height = Math.ceil(viewport.height * devicePixelRatio);
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;
          canvas.className = "mx-auto mb-4 block max-w-full rounded-lg bg-white shadow-md";
          canvas.setAttribute("aria-label", `${title}, halaman ${pageNumber}`);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas PDF tidak tersedia");
          await page.render({ canvasContext: context, viewport, transform: devicePixelRatio !== 1 ? [devicePixelRatio, 0, 0, devicePixelRatio, 0, 0] : undefined }).promise;
          if (!disposed) hostRef.current?.appendChild(canvas);
        }
        if (!disposed) setState("ready");
      } catch (cause) {
        if (!disposed) { setState("error"); setError(cause instanceof Error ? cause.message : "PDF tidak dapat dirender."); }
      }
    };
    void render();
    return () => { disposed = true; if (hostRef.current) hostRef.current.replaceChildren(); };
  }, [url, title]);

  return <div ref={hostRef} className={cn("min-h-[50vh] p-3", className)} style={style} role="document" aria-label={title}>
    {state === "ready" && <div className="sticky top-0 z-10 mb-3 rounded-md bg-slate-900/80 px-3 py-1.5 text-center text-xs font-medium text-white">{pageCount} halaman</div>}
    {state === "loading" && <div className="flex min-h-0 h-full items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Memuat PDF…</div>}
    {state === "error" && <div className="flex min-h-0 h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><FileWarning className="h-8 w-8 text-amber-600" /><p>PDF gagal dirender.</p><p className="max-w-md text-xs">{error}</p></div>}
  </div>;
}
