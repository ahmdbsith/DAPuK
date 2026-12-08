import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: "default" | "emerald" | "amber" | "orange" | "red" | "sky" | "slate";
}

const toneMap = {
  default: { card: "border-border/60 bg-card", icon: "bg-muted text-muted-foreground", value: "text-foreground" },
  emerald: { card: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300", value: "text-emerald-700 dark:text-emerald-300" },
  amber: { card: "border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20", icon: "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300", value: "text-amber-700 dark:text-amber-300" },
  orange: { card: "border-orange-200 bg-orange-50/50 dark:border-orange-900/50 dark:bg-orange-950/20", icon: "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300", value: "text-orange-700 dark:text-orange-300" },
  red: { card: "border-red-200 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20", icon: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300", value: "text-red-700 dark:text-red-300" },
  sky: { card: "border-sky-200 bg-sky-50/50 dark:border-sky-900/50 dark:bg-sky-950/20", icon: "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300", value: "text-sky-700 dark:text-sky-300" },
  slate: { card: "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/30", icon: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300", value: "text-slate-700 dark:text-slate-200" },
} as const;

export function StatCard({ label, value, subtitle, icon: Icon, tone = "default" }: StatCardProps) {
  const t = toneMap[tone];
  return (
    <Card className={`border ${t.card}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className={`mt-1 text-3xl font-black tracking-tight ${t.value}`}>{value}</p>
            {subtitle && <p className="mt-1 text-[11px] text-muted-foreground">{subtitle}</p>}
          </div>
          {Icon && <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.icon}`}><Icon className="h-5 w-5" /></div>}
        </div>
      </CardContent>
    </Card>
  );
}
