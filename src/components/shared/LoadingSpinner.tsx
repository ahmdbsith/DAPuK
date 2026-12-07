import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { RouteSkeleton } from "./RouteSkeleton";

interface LoadingSpinnerProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}

export function LoadingSpinner({ className, size = "md", label }: LoadingSpinnerProps) {
  const sizeMap = { sm: "h-4 w-4", md: "h-6 w-6", lg: "h-8 w-8" };
  return (
    <div className={cn("flex items-center justify-center gap-2", className)}>
      <Loader2 className={cn("animate-spin text-primary", sizeMap[size])} />
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  );
}

/**
 * Loader halaman: memakai skeleton yang sesuai bentuk rute aktif
 * (daftar → tabel, detail → grid info, form → isian, dst).
 */
export function PageLoader() {
  return <RouteSkeleton />;
}
