import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  name?: string;
  "aria-label"?: string;
  emptyText?: string;
}

const EDGE = 8;
const MAX_H = 256;
const MIN_H = 120;

export function Select({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
  disabled = false,
  className,
  id,
  name,
  "aria-label": ariaLabel,
  emptyText = "Tidak ada pilihan.",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [dir, setDir] = useState<"down" | "up">("down");
  const [maxH, setMaxH] = useState(MAX_H);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const needH = useRef(0);

  const selected = useMemo(() => options.find((o) => o.value === value) ?? null, [options, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("mousedown", onPointerDown); document.removeEventListener("keydown", onKey, true); };
  }, [open]);

  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    setRect(box);
    const vv = window.visualViewport;
    const vh = vv?.height ?? window.innerHeight;
    const offset = vv?.offsetTop ?? 0;
    const below = vh - (box.bottom - offset) - EDGE;
    const above = box.top - offset - EDGE;
    const want = Math.min(MAX_H, needH.current || MAX_H);
    const up = below < Math.max(MIN_H, want) && above > below;
    setDir(up ? "up" : "down");
    const space = up ? above : below;
    setMaxH(Math.max(MIN_H, Math.min(MAX_H, space)));
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
    const raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [open, measure]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current;
    const prev = el.style.maxHeight;
    el.style.maxHeight = "none";
    const needed = el.scrollHeight + 8;
    el.style.maxHeight = prev;
    if (Math.abs(needed - needH.current) > 1) { needH.current = needed; measure(); }
  }, [open, options.length, measure]);

  useEffect(() => {
    if (!open) return;
    const on = () => measure();
    window.addEventListener("resize", on);
    window.addEventListener("scroll", on, true);
    return () => { window.removeEventListener("resize", on); window.removeEventListener("scroll", on, true); };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-index="${highlight}"]`);
    item?.scrollIntoView({ block: "nearest" });
  }, [highlight, open]);

  const pick = (v: string) => { onChange(v); setOpen(false); triggerRef.current?.focus(); };

  const move = (step: 1 | -1) => {
    const n = options.length;
    if (!n) return;
    setHighlight((prev) => {
      let next = prev;
      for (let i = 0; i < n; i++) {
        next = (next + step + n) % n;
        if (!options[next]?.disabled) return next;
      }
      return prev;
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        const idx = Math.max(0, options.findIndex((o) => o.value === value && !o.disabled));
        setHighlight(idx);
        setOpen(true);
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); move(1); break;
      case "ArrowUp": e.preventDefault(); move(-1); break;
      case "Enter": {
        e.preventDefault();
        const item = options[highlight];
        if (item && !item.disabled) pick(item.value);
        break;
      }
      case "Tab": setOpen(false); break;
      default: break;
    }
  };

  const panelStyle: React.CSSProperties | undefined = rect
    ? {
        position: "fixed",
        top: dir === "down" ? rect.bottom + 6 : undefined,
        bottom: dir === "up" ? window.innerHeight - rect.top + 6 : undefined,
        left: Math.min(Math.max(EDGE, rect.left), Math.max(EDGE, window.innerWidth - rect.width - EDGE)),
        minWidth: rect.width,
        width: rect.width,
        maxWidth: Math.min(rect.width, window.innerWidth - EDGE * 2),
        zIndex: 120,
      }
    : undefined;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => { if (!v) { const idx = Math.max(0, options.findIndex((o) => o.value === value)); setHighlight(idx); } return !v; })}
        onKeyDown={onKeyDown}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary/50",
          "disabled:cursor-not-allowed disabled:opacity-60",
          !selected && "text-muted-foreground",
          open && "border-primary/50 ring-2 ring-ring/20"
        )}
      >
        <span className="min-w-0 truncate text-left">{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && rect && createPortal(
        <div
          ref={listRef}
          style={panelStyle}
          className={cn(
            "overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl",
            "animate-in fade-in-0 zoom-in-95"
          )}
        >
          <div role="listbox" className="max-h-[--max-h] overflow-y-auto p-1" style={{ maxHeight: maxH }}>
            {options.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">{emptyText}</p>
            ) : options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === highlight;
              return (
                <button
                  key={opt.value || `__${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-index={idx}
                  disabled={opt.disabled}
                  onMouseEnter={() => !opt.disabled && setHighlight(idx)}
                  onClick={() => !opt.disabled && pick(opt.value)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    isActive && "bg-accent text-accent-foreground",
                    isSelected ? "font-semibold text-foreground" : "text-foreground/90",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
