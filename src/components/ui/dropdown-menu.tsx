import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";

type Ctx = {
  open: boolean;
  setOpen: (v: boolean) => void;
  triggerRef: React.RefObject<HTMLElement>;
};
const DropdownCtx = React.createContext<Ctx | null>(null);
function useCtx() {
  const ctx = React.useContext(DropdownCtx);
  if (!ctx) throw new Error("DropdownMenu context missing");
  return ctx;
}

const DropdownMenu = ({ children }: { children: React.ReactNode }) => {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLElement>(null);
  return <DropdownCtx.Provider value={{ open, setOpen, triggerRef }}>{children}</DropdownCtx.Provider>;
};

const DropdownMenuTrigger = React.forwardRef<any, any>(({ asChild, children, ...props }, ref) => {
  const { open, setOpen, triggerRef } = useCtx();
  const handleClick = (e: any) => {
    children?.props?.onClick?.(e);
    setOpen(!open);
  };
  const mergedRef = (node: any) => {
    (triggerRef as any).current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as any).current = node;
  };
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as any, { ref: mergedRef, onClick: handleClick, "aria-haspopup": "menu", "aria-expanded": open, ...props });
  }
  return <button ref={mergedRef} type="button" onClick={handleClick} aria-haspopup="menu" aria-expanded={open} {...props}>{children}</button>;
});
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

const DropdownMenuContent = React.forwardRef<HTMLDivElement, any>(({ className, align = "start", sideOffset = 6, children, ...props }, ref) => {
  const { open, setOpen, triggerRef } = useCtx();
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [style, setStyle] = React.useState<React.CSSProperties>({});

  React.useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const t = triggerRef.current;
      if (!t) return;
      const r = t.getBoundingClientRect();
      const width = menuRef.current?.offsetWidth || 220;
      let left = align === "end" ? r.right - width : r.left;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const top = Math.min(r.bottom + sideOffset, window.innerHeight - 16);
      setStyle({ position: "fixed", top, left, zIndex: 80 });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [open, align, sideOffset, triggerRef]);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open, setOpen, triggerRef]);

  if (!open) return null;
  return createPortal(
    <div ref={(node) => { (menuRef as any).current = node; if (typeof ref === "function") ref(node); else if (ref) (ref as any).current = node; }}
      style={style}
      className={cn("min-w-[10rem] overflow-hidden rounded-xl border border-border/60 bg-popover p-1 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95", className)}
      role="menu"
      {...props}
    >
      {children}
    </div>,
    document.body
  );
});
DropdownMenuContent.displayName = "DropdownMenuContent";

const DropdownMenuItem = React.forwardRef<HTMLDivElement, any>(({ className, inset, onClick, ...props }, ref) => {
  const { setOpen } = useCtx();
  return (
    <div
      ref={ref}
      role="menuitem"
      tabIndex={0}
      onClick={(e) => { onClick?.(e); setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick?.(e as any); setOpen(false); } }}
      className={cn("relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent", inset && "pl-8", className)}
      {...props}
    />
  );
});
DropdownMenuItem.displayName = "DropdownMenuItem";

const DropdownMenuLabel = React.forwardRef<HTMLDivElement, any>(({ className, inset, ...props }, ref) => (
  <div ref={ref} className={cn("px-2 py-1.5 text-sm font-semibold", inset && "pl-8", className)} {...props} />
));
DropdownMenuLabel.displayName = "DropdownMenuLabel";

const DropdownMenuSeparator = React.forwardRef<HTMLDivElement, any>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("-mx-1 my-1 h-px bg-border/60", className)} {...props} />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";

const DropdownMenuGroup = ({ children }: any) => <div>{children}</div>;
const DropdownMenuPortal = ({ children }: any) => <>{children}</>;
const DropdownMenuSub = ({ children }: any) => <div>{children}</div>;
const DropdownMenuSubContent = React.forwardRef<HTMLDivElement, any>((props, ref) => <div ref={ref} {...props} />);
const DropdownMenuSubTrigger = React.forwardRef<HTMLDivElement, any>((props, ref) => <div ref={ref} {...props} />);
const DropdownMenuRadioGroup = ({ children }: any) => <div>{children}</div>;
const DropdownMenuCheckboxItem = React.forwardRef<HTMLDivElement, any>((props, ref) => <div ref={ref} {...props} />);
const DropdownMenuRadioItem = React.forwardRef<HTMLDivElement, any>((props, ref) => <div ref={ref} {...props} />);
const DropdownMenuShortcut = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span className={cn("ml-auto text-xs tracking-widest opacity-60", className)} {...props} />;

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
};
