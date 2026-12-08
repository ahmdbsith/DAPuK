import { useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

type PaperSize = "A4" | "F4" | "LETTER";
type Orientation = "portrait" | "landscape";

const PAPER_SIZES: Record<PaperSize, { label: string; width: string; height: string }> = {
  A4: { label: "A4 (210 x 297 mm)", width: "210mm", height: "297mm" },
  F4: { label: "F4/Folio (215 x 330 mm)", width: "215mm", height: "330mm" },
  LETTER: { label: "Letter (216 x 279 mm)", width: "216mm", height: "279mm" },
};
const ORIENTATION_OPTIONS = [
  { value: "portrait", label: "Portrait (Tegak)" },
  { value: "landscape", label: "Landscape (Mendatar)" },
] as const;
const MARGIN_OPTIONS = [
  { value: "10mm", label: "Sempit (10 mm)" },
  { value: "15mm", label: "Normal (15 mm)" },
  { value: "20mm", label: "Lebar (20 mm)" },
] as const;

function isPaperSize(value: string): value is PaperSize {
  return Object.prototype.hasOwnProperty.call(PAPER_SIZES, value);
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  documentTitle?: string;
  children: React.ReactNode;
}

export function PrintPreviewDialog({ open, onOpenChange, title, subtitle, documentTitle, children }: Props) {
  const [paper, setPaper] = useState<PaperSize>("A4");
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [margin, setMargin] = useState<"10mm" | "15mm" | "20mm">("10mm");
  const contentRef = useRef<HTMLDivElement | null>(null);

  const paperLabel = PAPER_SIZES[paper].label;
  const pageWidth = orientation === "portrait" ? PAPER_SIZES[paper].width : PAPER_SIZES[paper].height;
  const pageHeight = orientation === "portrait" ? PAPER_SIZES[paper].height : PAPER_SIZES[paper].width;
  const pageAspectRatio = `${Number.parseFloat(pageWidth)} / ${Number.parseFloat(pageHeight)}`;

  const handlePrint = () => {
    const node = contentRef.current;
    if (!node) return;
    const html = node.innerHTML;
    const win = window.open("", "_blank", "width=1200,height=800");
    if (!win) return;
    const docTitle = (documentTitle || title || "Cetak").replace(/[<>]/g, "");
    win.document.open();
    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${docTitle}</title>
  <style>
    @page { size: ${pageWidth} ${pageHeight}; margin: ${margin}; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111827; font-size: 11px; line-height: 1.4; }
    h1,h2,h3,p { margin: 0; }
    .print-header { margin-bottom: 12px; padding-bottom: 10px; border-bottom: 2px solid #0f2a4a; }
    .print-header .instansi { font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #334155; }
    .print-header .title { margin-top: 4px; font-size: 16px; font-weight: 800; color: #0f2a4a; }
    .print-header .subtitle { margin-top: 3px; font-size: 10px; color: #475569; }
    .print-meta { margin-top: 6px; font-size: 9px; color: #64748b; }
    .print-preview-document { width: 100%; color: #1e293b; }
    .print-preview-document table { width: 100%; table-layout: fixed; border-collapse: collapse; margin-top: 14px; }
    .print-preview-document thead { display: table-header-group; }
    .print-preview-document th, .print-preview-document td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
    .print-preview-document th { background: #eaf1f8 !important; color: #0f2a4a; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; }
    .print-preview-document td { font-size: 10px; }
    .print-preview-document tbody tr:nth-child(even) td { background: #f8fafc; }
    .print-preview-document tr { break-inside: avoid; page-break-inside: avoid; }
    .no-print { display: none !important; }
    .muted { color: #64748b; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 9px; font-weight: 700; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  ${html}
  <script>
    window.onload = function() {
      window.focus();
      setTimeout(function(){ window.print(); }, 250);
    };
    window.onafterprint = function(){ window.close(); };
  </script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[100] flex max-h-[calc(100dvh-2rem)] w-[96vw] max-w-6xl flex-col overflow-y-auto rounded-2xl border-border/70 bg-popover p-0 shadow-2xl lg:overflow-hidden">
        <DialogHeader className="border-b border-border/60 px-4 py-3 sm:px-5">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base"><Printer className="h-4 w-4 text-primary" /> Pratinjau Cetak</DialogTitle>
              <p className="mt-1 text-xs text-muted-foreground">Atur ukuran kertas lalu cetak atau simpan sebagai PDF.</p>
            </div>
          </div>
        </DialogHeader>

        <div className="grid gap-0 lg:min-h-0 lg:flex-1 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* Settings */}
          <div className="space-y-4 border-b border-border/60 bg-muted/20 p-4 lg:border-b-0 lg:border-r">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ukuran Kertas</label>
              <Select
                value={paper}
                onChange={(value) => { if (isPaperSize(value)) setPaper(value); }}
                options={Object.entries(PAPER_SIZES).map(([value, size]) => ({ value, label: size.label }))}
                aria-label="Ukuran kertas"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Orientasi</label>
              <Select
                value={orientation}
                onChange={(value) => {
                  if (value === "portrait" || value === "landscape") setOrientation(value);
                }}
                options={ORIENTATION_OPTIONS.map((option) => ({ ...option }))}
                aria-label="Orientasi kertas"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Margin</label>
              <Select
                value={margin}
                onChange={(value) => {
                  if (value === "10mm" || value === "15mm" || value === "20mm") setMargin(value);
                }}
                options={MARGIN_OPTIONS.map((option) => ({ ...option }))}
                aria-label="Margin kertas"
              />
            </div>

            <div className="rounded-xl border border-border/60 bg-background p-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Info</p>
              <p className="mt-1">Kertas: {paperLabel}</p>
              <p>Orientasi: {orientation === "portrait" ? "Portrait" : "Landscape"}</p>
              <p>Margin: {margin}</p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button onClick={handlePrint} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                <Printer className="h-4 w-4" /> Cetak / Simpan PDF
              </Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Tutup</Button>
            </div>
          </div>

          {/* Preview */}
          <div className="min-h-[352px] overflow-auto bg-slate-100 p-4 dark:bg-slate-900/40 lg:min-h-0">
            <div
              className="mx-auto max-w-full overflow-auto rounded-sm bg-white p-4 text-slate-900 shadow-lg sm:p-6"
              style={{ aspectRatio: pageAspectRatio }}
            >
              <div ref={contentRef} className="print-preview-document">
                <div className="print-header">
                  <p className="instansi">Pemerintah Kabupaten Ponorogo — Kecamatan Sampung</p>
                  <h2 className="title">{title}</h2>
                  {subtitle && <p className="subtitle">{subtitle}</p>}
                  <p className="print-meta">Dicetak: {new Date().toLocaleString("id-ID")}</p>
                </div>
                {children}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
