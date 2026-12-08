import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: "default" | "emerald" | "amber" | "orange" | "red" | "sky" | "slate";
}

export function StatCard({ label, value, subtitle, icon: Icon, tone = "default" }: StatCardProps) {
  const iconTone = tone === "default" || tone === "slate"
    ? "bg-muted text-muted-foreground"
    : "bg-primary/10 text-primary";

  return (
    <Card className="border-border bg-card">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-1 text-3xl font-black tracking-tight text-foreground">{value}</p>
            {subtitle && <p className="mt-1 text-[11px] text-muted-foreground">{subtitle}</p>}
          </div>
          {Icon && <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}><Icon className="h-5 w-5" /></div>}
        </div>
      </CardContent>
    </Card>
  );
}
