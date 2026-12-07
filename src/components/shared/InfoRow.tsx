import type { ReactNode } from "react";

export function InfoRow({ label, value, mono }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/40 py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className={`text-sm text-foreground sm:text-right ${mono ? "font-mono" : ""}`}>{value || "-"}</span>
    </div>
  );
}
