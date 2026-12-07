import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  min?: string;
  max?: string;
  withTime?: boolean;
}

const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const DAYS = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];

function pad(n: number) { return String(n).padStart(2, "0"); }
function toISODate(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function parseValue(value: string, withTime: boolean) {
  if (!value) return null;
  if (withTime) {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return null;
    return { y:+m[1], mo:+m[2]-1, d:+m[3], h:+m[4], mi:+m[5] };
  }
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return { y:+m[1], mo:+m[2]-1, d:+m[3], h:0, mi:0 };
}
function formatDisplay(value: string, withTime: boolean) {
  const p = parseValue(value, withTime);
  if (!p) return "";
  const date = `${pad(p.d)} ${MONTHS[p.mo]} ${p.y}`;
  return withTime ? `${date}, ${pad(p.h)}:${pad(p.mi)} WIB` : date;
}
function daysInMonth(y: number, m: number) { return new Date(y, m+1, 0).getDate(); }

export function DatePicker({ value, onChange, placeholder, disabled, className, id, "aria-label": ariaLabel, min, max, withTime = false }: DatePickerProps) {
  const parsed = parseValue(value, withTime);
  const today = new Date();
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(parsed?.y ?? today.getFullYear());
  const [viewM, setViewM] = useState(parsed?.mo ?? today.getMonth());
  const [hour, setHour] = useState(parsed?.h ?? 8);
  const [minute, setMinute] = useState(parsed?.mi ?? 0);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [dir, setDir] = useState<"down"|"up">("down");

  useEffect(() => { if (open) { const p = parseValue(value, withTime); const base = p ?? { y: today.getFullYear(), mo: today.getMonth(), d: today.getDate(), h: 8, mi: 0 }; setViewY(base.y); setViewM(base.mo); setHour(base.h); setMinute(base.mi); } }, [open, value, withTime]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { const t = e.target as Node; if (rootRef.current?.contains(t) || panelRef.current?.contains(t)) return; setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const calc = () => {
      const el = btnRef.current; if (!el) return;
      const b = el.getBoundingClientRect(); setRect(b);
      const spaceBelow = window.innerHeight - b.bottom - 8;
      const spaceAbove = b.top - 8;
      setDir(spaceBelow < 360 && spaceAbove > spaceBelow ? "up" : "down");
    };
    calc();
    window.addEventListener("resize", calc);
    window.addEventListener("scroll", calc, true);
    return () => { window.removeEventListener("resize", calc); window.removeEventListener("scroll", calc, true); };
  }, [open]);

  const firstDay = new Date(viewY, viewM, 1).getDay();
  const total = daysInMonth(viewY, viewM);
  const cells = useMemo(() => {
    const arr: Array<{ d: number; m: number; y: number; outside: boolean }> = [];
    const prevTotal = daysInMonth(viewY, (viewM + 11) % 12);
    const prevY = viewM === 0 ? viewY - 1 : viewY;
    const prevM = (viewM + 11) % 12;
    for (let i = firstDay - 1; i >= 0; i--) arr.push({ d: prevTotal - i, m: prevM, y: prevY, outside: true });
    for (let d = 1; d <= total; d++) arr.push({ d, m: viewM, y: viewY, outside: false });
    const nextY = viewM === 11 ? viewY + 1 : viewY;
    const nextM = (viewM + 1) % 12;
    let nd = 1;
    while (arr.length % 7 !== 0) arr.push({ d: nd++, m: nextM, y: nextY, outside: true });
    return arr;
  }, [viewY, viewM, firstDay, total]);

  const minDate = min ? min.slice(0,10) : "";
  const maxDate = max ? max.slice(0,10) : "";

  const commit = (y:number, mo:number, d:number, h=hour, mi=minute) => {
    const dateStr = `${y}-${pad(mo+1)}-${pad(d)}`;
    if (minDate && dateStr < minDate) return;
    if (maxDate && dateStr > maxDate) return;
    if (withTime) onChange(`${dateStr}T${pad(h)}:${pad(mi)}`);
    else onChange(dateStr);
    if (!withTime) setOpen(false);
  };

  const display = formatDisplay(value, withTime);
  const selectedISO = parsed ? `${parsed.y}-${pad(parsed.mo+1)}-${pad(parsed.d)}` : "";
  const todayISO = toISODate(today);

  const panelStyle: React.CSSProperties | undefined = rect ? {
    position: "fixed",
    zIndex: 120,
    top: dir === "down" ? rect.bottom + 6 : undefined,
    bottom: dir === "up" ? window.innerHeight - rect.top + 6 : undefined,
    left: Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 340)),
    width: 328,
  } : undefined;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={btnRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary/50",
          "disabled:cursor-not-allowed disabled:opacity-60",
          !display && "text-muted-foreground",
          open && "border-primary/50 ring-2 ring-ring/20"
        )}
      >
        <span className="min-w-0 truncate text-left">{display || (placeholder ?? (withTime ? "Pilih tanggal & waktu" : "Pilih tanggal"))}</span>
        <span className="flex items-center gap-1 text-muted-foreground">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Hapus tanggal"
              onClick={(e) => { e.stopPropagation(); onChange(""); }}
              className="rounded p-0.5 hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          {withTime ? <Clock className="h-4 w-4 shrink-0" /> : <CalendarIcon className="h-4 w-4 shrink-0" />}
        </span>
      </button>

      {open && rect && createPortal(
        <div ref={panelRef} style={panelStyle} className="rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl animate-in fade-in-0 zoom-in-95">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted" onClick={() => { const d = new Date(viewY, viewM - 1, 1); setViewY(d.getFullYear()); setViewM(d.getMonth()); }} aria-label="Bulan sebelumnya"><ChevronLeft className="h-4 w-4" /></button>
            <div className="text-sm font-bold text-foreground">{MONTHS[viewM]} {viewY}</div>
            <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted" onClick={() => { const d = new Date(viewY, viewM + 1, 1); setViewY(d.getFullYear()); setViewM(d.getMonth()); }} aria-label="Bulan berikutnya"><ChevronRight className="h-4 w-4" /></button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {DAYS.map((d) => <div key={d} className="py-1 text-center text-[11px] font-semibold text-muted-foreground">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((c, i) => {
              const iso = `${c.y}-${pad(c.m+1)}-${pad(c.d)}`;
              const isSelected = iso === selectedISO;
              const isToday = iso === todayISO;
              const blocked = (minDate && iso < minDate) || (maxDate && iso > maxDate);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!!blocked}
                  onClick={() => commit(c.y, c.m, c.d)}
                  className={cn(
                    "h-9 rounded-lg text-sm transition-colors",
                    c.outside && "text-muted-foreground/40",
                    !c.outside && "text-foreground",
                    !isSelected && !blocked && "hover:bg-accent hover:text-accent-foreground",
                    isToday && !isSelected && "ring-1 ring-primary/30 font-semibold",
                    isSelected && "bg-primary text-primary-foreground font-bold shadow-sm",
                    blocked && "opacity-35 cursor-not-allowed"
                  )}
                >
                  {c.d}
                </button>
              );
            })}
          </div>

          {withTime && (
            <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Waktu</span>
              <div className="ml-auto flex items-center gap-1">
                <input type="number" min={0} max={23} value={pad(hour)} onChange={(e) => { const h = Math.max(0, Math.min(23, Number(e.target.value))); setHour(h); if (parsed) commit(parsed.y, parsed.mo, parsed.d, h, minute); }} className="h-9 w-14 rounded-lg border border-input bg-background px-2 text-center text-sm outline-none focus:ring-2 focus:ring-ring/30" />
                <span className="text-sm font-semibold text-muted-foreground">:</span>
                <input type="number" min={0} max={59} value={pad(minute)} onChange={(e) => { const m = Math.max(0, Math.min(59, Number(e.target.value))); setMinute(m); if (parsed) commit(parsed.y, parsed.mo, parsed.d, hour, m); }} className="h-9 w-14 rounded-lg border border-input bg-background px-2 text-center text-sm outline-none focus:ring-2 focus:ring-ring/30" />
                <span className="text-xs text-muted-foreground">WIB</span>
              </div>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
            <button type="button" className="text-xs font-semibold text-muted-foreground hover:text-foreground" onClick={() => { onChange(""); setOpen(false); }}>Kosongkan</button>
            <div className="flex items-center gap-2">
              <button type="button" className="rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/80" onClick={() => { const n = new Date(); setViewY(n.getFullYear()); setViewM(n.getMonth()); setHour(n.getHours()); setMinute(n.getMinutes()); commit(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()); }}>Hari ini</button>
              {withTime && <button type="button" className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90" onClick={() => setOpen(false)}>Selesai</button>}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
