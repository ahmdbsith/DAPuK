import { useMemo, useState } from "react";
import { History, Search, Filter } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { SectionCard } from "@/components/shared/SectionCard";
import { Select } from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils/format";

export function RiwayatSayaPage() {
  const { profile } = useAuth();
  const { activities } = useDapuk();
  const [q, setQ] = useState("");
  const [action, setAction] = useState("ALL");

  const mine = useMemo(() => activities.filter((a) => a.userId === profile?.id), [activities, profile?.id]);

  const actionOptions = useMemo(() => {
    const set = new Set<string>();
    mine.forEach((a) => { if (a.action) set.add(a.action); });
    return [{ value: "ALL", label: "Semua aksi" }, ...Array.from(set).sort().map((v) => ({ value: v, label: v }))];
  }, [mine]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return mine.filter((a) => {
      if (action !== "ALL" && a.action !== action) return false;
      if (!query) return true;
      const hay = `${a.action} ${a.description} ${a.disposisiId}`.toLowerCase();
      return hay.includes(query);
    });
  }, [mine, q, action]);

  const today = new Date().toDateString();
  const todayCount = mine.filter((a) => new Date(a.timestamp).toDateString() === today).length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Akun" title="Riwayat Aktivitas Saya" description="Jejak aktivitas yang Anda lakukan di DAPuK." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Aktivitas" value={mine.length} icon={History} tone="slate" />
        <StatCard label="Hari Ini" value={todayCount} icon={History} tone="sky" />
        <StatCard label="Hasil Filter" value={filtered.length} icon={Filter} tone="emerald" />
      </div>

      <SectionCard title="Daftar Aktivitas" description="Riwayat terbaru ditampilkan lebih dulu.">
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari aksi/deskripsi..." className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 pl-9 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30" />
          </div>
          <Select value={action} onChange={setAction} options={actionOptions} aria-label="Filter aksi" />
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={History} title="Belum ada aktivitas" description="Aktivitas Anda akan tercatat saat Anda melakukan tindakan di sistem." />
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => (
              <div key={a.id} className="rounded-xl border border-border/60 bg-background p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground">{a.action}</span>
                      {a.disposisiId && <span className="text-[11px] text-muted-foreground">Ref disposisi: {a.disposisiId}</span>}
                    </div>
                    <p className="mt-2 text-sm text-foreground">{a.description}</p>
                  </div>
                  <p className="shrink-0 text-xs text-muted-foreground">{formatDateTime(a.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
