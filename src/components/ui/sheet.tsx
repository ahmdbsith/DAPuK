import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type SheetCtx = { open: boolean; onOpenChange?: (v: boolean) => void };
const Ctx = React.createContext<SheetCtx>({ open: false });

const Sheet = ({ open, onOpenChange, children }: { open?: boolean; onOpenChange?: (v: boolean) => void; children: React.ReactNode }) => (
  <Ctx.Provider value={{ open: !!open, onOpenChange }}>{children}</Ctx.Provider>
);
const SheetTrigger = ({ children, asChild }: any) => children;
const SheetClose = ({ children, ...props }: any) => {
  const { onOpenChange } = React.useContext(Ctx);
  return <button type="button" onClick={() => onOpenChange?.(false)} {...props}>{children}</button>;
};
const SheetPortal = ({ children }: any) => <>{children}</>;
const SheetOverlay = ({ className, ...props }: any) => <div className={cn("fixed inset-0 z-50 bg-black/50", className)} {...props} />;

const sideClass: Record<string, string> = {
  left: "inset-y-0 left-0 h-full w-3/4 max-w-sm border-r data-[state=open]:animate-in data-[state=open]:slide-in-from-left",
  right: "inset-y-0 right-0 h-full w-3/4 max-w-sm border-l data-[state=open]:animate-in data-[state=open]:slide-in-from-right",
  top: "inset-x-0 top-0 border-b",
  bottom: "inset-x-0 bottom-0 border-t",
};

const SheetContent = React.forwardRef<HTMLDivElement, any>(({ side = "right", className, children, hideClose = false, ...props }, ref) => {
  const { open, onOpenChange } = React.useContext(Ctx);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenChange?.(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onOpenChange]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={() => onOpenChange?.(false)} />
      <div ref={ref} data-state={open ? "open" : "closed"} className={cn("fixed z-50 bg-background shadow-2xl transition-transform duration-300 ease-out", sideClass[side] || sideClass.right, className)} {...props}>
        {children}
        {!hideClose && (
          <button type="button" onClick={() => onOpenChange?.(false)} className="absolute right-3 top-3 rounded-lg bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400">
            <X className="h-4 w-4" /><span className="sr-only">Tutup</span>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
});
SheetContent.displayName = "SheetContent";

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("flex flex-col space-y-2 text-center sm:text-left", className)} {...props} />;
const SheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)} {...props} />;
const SheetTitle = React.forwardRef<HTMLHeadingElement, any>(({ className, ...props }, ref) => <h2 ref={ref} className={cn("text-lg font-semibold text-foreground", className)} {...props} />);
const SheetDescription = React.forwardRef<HTMLParagraphElement, any>(({ className, ...props }, ref) => <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />);

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetOverlay, SheetPortal, SheetTitle, SheetTrigger };
