import { Card, CardContent } from "@/components/ui/card";

export function DashboardStatCard({
  label, value, subtitle, icon: Icon, className = "",
}: {
  label: string;
  value: number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <Card className={`border-border bg-card ${className}`} title={subtitle}>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[10px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">
              {label}
            </p>
            <p className="mt-1.5 text-2xl font-black leading-none tracking-tight text-foreground sm:mt-2 sm:text-3xl">
              {value}
            </p>
            <p className="mt-1 hidden text-[11px] leading-snug text-muted-foreground sm:block">{subtitle}</p>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-10 sm:w-10 sm:rounded-xl">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
