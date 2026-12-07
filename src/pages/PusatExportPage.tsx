import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer, Database, Users, ClipboardList, Activity } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionCard } from "@/components/shared/SectionCard";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { STATUS_LABELS } from "@/constants";
import { formatDateTime } from "@/lib/utils/format";
import { toast } from "@/hooks/useToast";

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(escape).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function PusatExportPage() {
  const { profile } = useAuth();
  const { users, disposisi, activities, visibleDisposisi } = useDapuk();
  const [dispoScope, setDispoScope] = useState<"visible" | "all">("visible");

  const dispoData = useMemo(() => (dispoScope === "all" && profile?.role !== "PIC" ? disposisi : visibleDisposisi), [dispoScope, profile?.role, disposisi, visibleDisposisi]);
  const activityData = useMemo(() => {
    if (profile?.role === "PIC") return activities.filter((a) => a.userId === profile.id);
    return activities;
  }, [profile?.role, profile?.id, activities]);

  const exportDisposisi = () => {
    const header = ["Nomor Agenda", "Tanggal Disposisi", "Tanggal Surat", "Nomor Surat", "Asal Surat", "Perihal", "PIC", "Status", "Progress", "Tenggat", "Selesai Pada", "Kendala", "Catatan Pimpinan"];
    const rows = dispoData.map((d) => [d.nomorAgenda, d.tanggalDisposisi, d.tanggalSurat, d.nomorSurat, d.asalSurat, d.perihal, d.picNama, STATUS_LABELS[d.status], `${d.progress}%`, formatDateTime(d.tenggatWaktu), d.selesaiAt ? formatDateTime(d.selesaiAt) : "", d.kendala || "", d.catatanPimpinan || ""]);
    downloadCsv(`dapuk-disposisi-${new Date().toISOString().slice(0,10)}.csv`, [header, ...rows]);
    toast({ title: "Export berhasil", description: `${rows.length} disposisi diexport.`, variant: "success" });
  };

  const exportUsers = () => {
    const header = ["Nama", "Username", "Role", "Jabatan", "NIP", "Email", "Status"];
    const rows = users.map((u) => [u.nama || "", u.username || "", u.role || "", u.jabatan || "", String(u.nip || ""), u.email || "", u.isActive === false ? "Nonaktif" : "Aktif"]);
    downloadCsv(`dapuk-pengguna-${new Date().toISOString().slice(0,10)}.csv`, [header, ...rows]);
    toast({ title: "Export berhasil", description: `${rows.length} pengguna diexport.`, variant: "success" });
  };

  const exportActivities = () => {
    const header = ["Waktu", "User", "Role", "Aksi", "Deskripsi", "Disposisi ID"];
    const rows = activityData.map((a) => [formatDateTime(a.timestamp), a.userName || "", a.userRole || "", a.action, a.description, a.disposisiId || ""]);
    downloadCsv(`dapuk-aktivitas-${new Date().toISOString().slice(0,10)}.csv`, [header, ...rows]);
    toast({ title: "Export berhasil", description: `${rows.length} aktivitas diexport.`, variant: "success" });
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Pusat Export" description="Ekspor data DAPuK untuk arsip, evaluasi, atau pelaporan." actions={<Button variant="outline" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" /> Cetak Halaman</Button>} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Disposisi" value={dispoData.length} icon={ClipboardList} tone="sky" subtitle="siap diexport" />
        <StatCard label="Pengguna" value={users.length} icon={Users} tone="slate" subtitle="akun terdaftar" />
        <StatCard label="Aktivitas" value={activityData.length} icon={Activity} tone="amber" subtitle="log tercatat" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Export Disposisi" description="Ekspor daftar disposisi beserta status dan keterangan.">
          <div className="space-y-4">
            {profile?.role !== "PIC" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cakupan Data</label>
                <Select value={dispoScope} onChange={(v) => setDispoScope(v as "visible" | "all")} options={[{ value: "visible", label: "Sesuai akses saya" }, { value: "all", label: "Semua disposisi" }]} />
              </div>
            )}
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
              <p>Kolom: nomor agenda, tanggal, surat, asal, perihal, PIC, status, progress, tenggat, selesai, kendala, catatan pimpinan.</p>
              <p className="mt-1">Format: CSV (UTF-8 BOM, bisa dibuka Excel).</p>
            </div>
            <Button onClick={exportDisposisi} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]"><Download className="h-4 w-4" /> Export Disposisi CSV</Button>
          </div>
        </SectionCard>

        <SectionCard title="Export Pengguna" description="Ekspor daftar akun pengguna DAPuK.">
          <div className="space-y-4">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
              <p>Kolom: nama, username, role, jabatan, NIP, email, status.</p>
              <p className="mt-1">Password tidak diexport demi keamanan.</p>
            </div>
            <Button onClick={exportUsers} variant="outline" className="gap-2"><FileSpreadsheet className="h-4 w-4" /> Export Pengguna CSV</Button>
          </div>
        </SectionCard>

        <SectionCard title="Export Aktivitas / Audit" description="Ekspor log aktivitas untuk audit internal." className="xl:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
              <p>Kolom: waktu, user, role, aksi, deskripsi, referensi.</p>
              <p className="mt-1">Gunakan untuk rekam jejak tindak lanjut disposisi.</p>
            </div>
            <Button onClick={exportActivities} variant="outline" className="gap-2"><Database className="h-4 w-4" /> Export Aktivitas CSV</Button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
