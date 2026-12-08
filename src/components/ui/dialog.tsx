import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface DialogContextValue {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
}
const DialogContext = React.createContext<DialogContextValue>({ open: false });

const Dialog = ({ open, onOpenChange, children }: { open?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }) => {
  return <DialogContext.Provider value={{ open: !!open, onOpenChange }}>{children}</DialogContext.Provider>;
};

const DialogTrigger = ({ children, asChild, ...props }: any) => {
  const { onOpenChange } = React.useContext(DialogContext);
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as any, { onClick: (e: any) => { (children as React.ReactElement<any>).props?.onClick?.(e); onOpenChange?.(true); } });
  }
  return <button type="button" onClick={() => onOpenChange?.(true)} {...props}>{children}</button>;
};

const DialogPortal = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const DialogClose = ({ children, className, ...props }: any) => {
  const { onOpenChange } = React.useContext(DialogContext);
  return <button type="button" className={className} onClick={() => onOpenChange?.(false)} {...props}>{children}</button>;
};

const DialogOverlay = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px]", className)} {...props} />
));
DialogOverlay.displayName = "DialogOverlay";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const DialogContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { hideClose?: boolean }>(
  ({ className, children, hideClose, ...props }, ref) => {
    const { open, onOpenChange } = React.useContext(DialogContext);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const onOpenChangeRef = React.useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    React.useEffect(() => {
      if (!open) return;
      const previous = document.activeElement as HTMLElement | null;
      const panel = panelRef.current;
      const focusFirst = () => {
        const active = document.activeElement as HTMLElement | null;
        // Jangan paksa pindah fokus bila user sudah fokus di dalam dialog.
        if (active && panel?.contains(active)) return;
        const nodes = panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (nodes && nodes.length > 0) nodes[0].focus();
        else panel?.focus();
      };
      const raf = requestAnimationFrame(focusFirst);

      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        cancelAnimationFrame(raf);
        document.body.style.overflow = prevOverflow;
        previous?.focus?.();
      };
    }, [open]);

    React.useEffect(() => {
      if (!open) return;
      const onKey = (e: KeyboardEvent) => {
        const panel = panelRef.current;
        if (e.key === "Escape") {
          onOpenChangeRef.current?.(false);
          return;
        }
        if (e.key !== "Tab" || !panel) return;
        const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null,
        );
        if (nodes.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      };

      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
      };
    }, [open]);

    if (!open) return null;

    return createPortal(
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => onOpenChange?.(false)} />
        <div
          ref={(node) => {
            panelRef.current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) (ref as unknown as { current: HTMLDivElement | null }).current = node;
          }}
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          className={cn(
            "relative z-10 grid max-h-[calc(100dvh-2rem)] w-full max-w-lg gap-4 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-6 shadow-2xl outline-none animate-in fade-in-0 zoom-in-95 duration-200",
            className,
          )}
          {...props}
        >
          {children}
          {!hideClose && (
            <button
              type="button"
              onClick={() => onOpenChange?.(false)}
              className="absolute right-3 top-3 rounded-lg bg-slate-100 p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-ring dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>,
      document.body
    );
  }
);
DialogContent.displayName = "DialogContent";

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left pr-8", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)} {...props} />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(({ className, ...props }, ref) => (
  <h2 ref={ref} className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
));
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
