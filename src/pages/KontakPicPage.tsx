import { useMemo, useState } from "react";
import { Phone, Search, Mail, UserCircle2 } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionCard } from "@/components/shared/SectionCard";
import { StatCard } from "@/components/shared/StatCard";
import { Input } from "@/components/ui/input";
import { sortUsersByHierarchy } from "@/lib/utils/user";

export function KontakPicPage() {
  const { users, disposisi } = useDapuk();
  const [q, setQ] = useState("");

  const pics = useMemo(() => sortUsersByHierarchy(users.filter((u) => u.role === "PIC")), [users]);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return pics.map((u) => {
      const total = disposisi.filter((d) => d.picId === u.id).length;
      const aktif = disposisi.filter((d) => d.picId === u.id && !["SELESAI_TEPAT", "SELESAI_TERLAMBAT"].includes(d.status)).length;
      return { u, total, aktif };
    }).filter(({ u }) => {
      if (!query) return true;
      const hay = `${u.nama} ${u.jabatan} ${u.username} ${u.email} ${u.nip || ""}`.toLowerCase();
      return hay.includes(query);
    }).sort((a, b) => a.u.nama.localeCompare(b.u.nama));
  }, [pics, disposisi, q]);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Pengguna" title="Kontak PIC" description="Daftar kontak PIC untuk koordinasi tindak lanjut disposisi." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total PIC" value={pics.length} icon={UserCircle2} tone="slate" />
        <StatCard label="PIC Aktif (punya tugas)" value={rows.filter((r) => r.aktif > 0).length} icon={Phone} tone="amber" />
        <StatCard label="Total Disposisi PIC" value={disposisi.filter((d) => d.picId).length} icon={Mail} tone="sky" />
      </div>
      <SectionCard title="Daftar PIC" description="Gunakan informasi ini untuk koordinasi internal.">
        <div className="mb-4 max-w-sm relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama/jabatan/username..." className="pl-9" />
        </div>
        {rows.length === 0 ? <EmptyState icon={UserCircle2} title="PIC tidak ditemukan" description="Tidak ada PIC yang cocok dengan pencarian." /> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ u, total, aktif }) => (
              <div key={u.id} className="rounded-xl border border-border/60 bg-background p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a]/10 text-[#0f2a4a] font-bold">
                    {(u.nama || "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{u.nama}</p>
                    <p className="text-xs text-muted-foreground">{u.jabatan || "-"}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <p><span className="font-medium text-foreground/80">Username:</span> {u.username || "-"}</p>
                  <p><span className="font-medium text-foreground/80">Email:</span> {u.email || "-"}</p>
                  <p><span className="font-medium text-foreground/80">NIP:</span> {u.nip || "-"}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">Total: {total}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${aktif > 0 ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"}`}>Aktif: {aktif}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
