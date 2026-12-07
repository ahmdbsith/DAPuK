import { Card, CardContent } from "@/components/ui/card";

export function DashboardStatCard({
  label, value, subtitle, icon: Icon, tone, className = "",
}: {
  label: string;
  value: number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "green" | "amber" | "emerald" | "red";
  className?: string;
}) {
  const tones: Record<string, { card: string; icon: string; value: string }> = {
    slate: { card: "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900", icon: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", value: "text-slate-900 dark:text-slate-100" },
    green: { card: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/70 dark:bg-emerald-950/30", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300", value: "text-emerald-700 dark:text-emerald-300" },
    amber: { card: "border-amber-200 bg-amber-50/50 dark:border-amber-900/70 dark:bg-amber-950/30", icon: "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300", value: "text-amber-700 dark:text-amber-300" },
    emerald: { card: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/70 dark:bg-emerald-950/30", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300", value: "text-emerald-700 dark:text-emerald-300" },
    red: { card: "border-red-200 bg-red-50/50 dark:border-red-900/70 dark:bg-red-950/30", icon: "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300", value: "text-red-700 dark:text-red-300" },
  };
  const t = tones[tone];
  return (
    <Card className={`border ${t.card} shadow-sm ${className}`} title={subtitle}>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[10px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">
              {label}
            </p>
            <p className={`mt-1.5 text-2xl font-black leading-none tracking-tight sm:mt-2 sm:text-3xl ${t.value}`}>
              {value}
            </p>
            <p className="mt-1 hidden text-[11px] leading-snug text-muted-foreground sm:block">{subtitle}</p>
          </div>
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${t.icon}`}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
