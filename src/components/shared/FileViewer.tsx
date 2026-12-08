import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, RotateCcw, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { PdfViewer } from "@/components/shared/PdfViewer";

interface FileViewerProps {
  url: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
}

type FileKind = "image" | "pdf" | "other";

function detectKind(url: string): FileKind {
  const lower = url.toLowerCase();
  if (lower.startsWith("data:image/")) return "image";
  if (lower.startsWith("data:application/pdf")) return "pdf";
  const path = url.split("?")[0]!.toLowerCase();
  if (/\.(jpe?g|png|gif|webp|bmp|avif)$/.test(path)) return "image";
  if (/\.pdf$/.test(path)) return "pdf";
  if (/\.(docx?|xlsx?|pptx?|txt|csv|zip|rar)$/.test(path)) return "other";
  // URL Cloudinary: PDF biasanya berada di resource image, dokumen lain di raw.
  if (url.includes("/image/upload/") && !/\.pdf$/.test(path)) return "image";
  if (url.includes("/raw/upload/")) return "other";
  return "other";
}

/** Viewer file dalam modal — foto dengan zoom, dokumen PDF dengan embed. */
export function FileViewer({ url, open, onOpenChange, title = "Pratinjau Dokumen" }: FileViewerProps) {
  const [zoom, setZoom] = useState(1);
  const kind = detectKind(url);
  const [fullscreen, setFullscreen] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && fullscreen) setFullscreen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, fullscreen]);

  useEffect(() => {
    if (open) { setZoom(1); setFullscreen(false); setImageError(false); }
  }, [open, url]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[calc(100dvh-2rem)] min-h-0 flex-col gap-3 overflow-hidden",
          fullscreen ? "h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-none rounded-2xl sm:max-w-none" : kind === "image" ? "sm:max-w-3xl" : "sm:max-w-4xl",
        )}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 truncate text-base">
            <FileText className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{title}</span>
          </DialogTitle>
        </DialogHeader>

        {/* Kontrol zoom untuk gambar */}
        {kind === "image" && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline" size="icon" className="h-8 w-8"
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
              disabled={zoom <= 0.5} aria-label="Perkecil"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="w-14 text-center text-xs font-bold tabular-nums text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="outline" size="icon" className="h-8 w-8"
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              disabled={zoom >= 3} aria-label="Perbesar"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="outline" size="icon" className="h-8 w-8"
              onClick={() => setZoom(1)} aria-label="Atur ulang zoom"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setFullscreen((value) => !value)} aria-label={fullscreen ? "Keluar dari layar penuh" : "Layar penuh"}>
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Area pratinjau */}
        <div className="custom-scrollbar min-h-0 flex-1 overflow-auto rounded-xl border border-border/50 bg-muted/30">
          {kind === "image" ? (
            <div className="flex min-h-[50vh] items-center justify-center p-3">
              {imageError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">Gambar tidak dapat dimuat. Silakan unduh file untuk memeriksanya.</div>
              ) : (
                <img
                  src={url}
                  alt={title}
                  loading="eager"
                  decoding="async"
                  onError={() => setImageError(true)}
                  className="max-h-[68dvh] rounded-lg object-contain shadow-lg transition-transform duration-200"
                  style={{ transform: `scale(${zoom})` }}
                />
              )}
            </div>
          ) : kind === "pdf" ? (
            <PdfViewer url={url} title={title} className="min-h-0 overflow-auto bg-slate-100" style={{ height: "min(72dvh, calc(100dvh - 11rem))" }} />
          ) : (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-6 text-center">
              <FileText className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Pratinjau tidak tersedia untuk format ini.</p>
              <p className="max-w-md text-xs text-muted-foreground">Silakan buka file di tab baru atau unduh file untuk membukanya menggunakan aplikasi yang sesuai.</p>
            </div>
          )}
        </div>

        {/* Aksi */}
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" /> Buka di Tab Baru
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href={url} download target="_blank" rel="noopener noreferrer">
              <Download className="mr-2 h-4 w-4" /> Unduh
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
