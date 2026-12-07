export function Info({ label, value, sub, multiline }: { label: string; value: string; sub?: string; multiline?: boolean }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm text-foreground ${multiline ? "whitespace-pre-wrap leading-relaxed" : "font-medium"}`}>{value || "-"}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
