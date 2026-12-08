import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2, FileText, Copy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/hooks/useToast";
import { fetchTemplates, saveTemplate, deleteTemplate, type SuratTemplate } from "@/services/templates";
import { formatDateTime } from "@/lib/utils/format";

const emptyForm = { nama: "", jenis: "SURAT_KELUAR" as SuratTemplate["jenis"], deskripsi: "", konten: "", aktif: true };

export function TemplateSuratPage() {
  const { profile } = useAuth();
  const canManage = profile?.role === "ADMIN" || profile?.role === "PIMPINAN";
  const [items, setItems] = useState<SuratTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SuratTemplate | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let alive = true;
    fetchTemplates().then((data) => { if (alive) setItems(data); }).catch(() => {}).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((i) => !query || `${i.nama} ${i.jenis} ${i.deskripsi || ""}`.toLowerCase().includes(query));
  }, [items, q]);

  const reset = () => { setForm(emptyForm); setEditingId(null); };

  const startEdit = (t: SuratTemplate) => {
    setEditingId(t.id);
    setForm({ nama: t.nama, jenis: t.jenis, deskripsi: t.deskripsi || "", konten: t.konten, aktif: t.aktif });
  };

  const handleSave = async () => {
    if (!canManage) return;
    if (!form.nama.trim() || !form.konten.trim()) {
      toast({ title: "Data belum lengkap", description: "Nama dan konten template wajib diisi.", variant: "destructive" });
      return;
    }
    const now = new Date().toISOString();
    const payload: SuratTemplate = {
      id: editingId || `tpl-${Date.now()}`,
      nama: form.nama.trim(),
      jenis: form.jenis,
      deskripsi: form.deskripsi.trim(),
      konten: form.konten,
      aktif: form.aktif,
      createdAt: editingId ? (items.find((i) => i.id === editingId)?.createdAt || now) : now,
      updatedAt: now,
      createdBy: profile?.displayName || profile?.username,
    };
    try {
      await saveTemplate(payload);
      setItems((prev) => editingId ? prev.map((i) => i.id === editingId ? payload : i) : [payload, ...prev]);
      toast({ title: "Template disimpan", description: `Template "${payload.nama}" berhasil disimpan.`, variant: "success" });
      reset();
    } catch (err) {
      toast({ title: "Gagal menyimpan", description: err instanceof Error ? err.message : "Terjadi kesalahan.", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteTemplate(confirmDelete.id);
      setItems((prev) => prev.filter((i) => i.id !== confirmDelete.id));
      toast({ title: "Template dihapus", description: "Template berhasil dihapus.", variant: "default" });
    } catch (err) {
      toast({ title: "Gagal menghapus", description: err instanceof Error ? err.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setConfirmDelete(null);
    }
  };

  const copyContent = async (t: SuratTemplate) => {
    try { await navigator.clipboard.writeText(t.konten); toast({ title: "Disalin", description: "Konten template disalin.", variant: "success" }); }
    catch { toast({ title: "Gagal menyalin", description: "Clipboard tidak tersedia.", variant: "destructive" }); }
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Administrasi" title="Template Surat" description="Kelola template surat/disposisi untuk mempercepat administrasi." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Template" value={items.length} tone="slate" icon={FileText} />
        <StatCard label="Aktif" value={items.filter((i) => i.aktif).length} tone="emerald" icon={FileText} />
        <StatCard label="Nonaktif" value={items.filter((i) => !i.aktif).length} tone="amber" icon={FileText} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {canManage && (
          <Card className="border-border/60 xl:col-span-1">
            <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">{editingId ? "Edit Template" : "Buat Template"}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><label className="mb-1.5 block text-sm font-medium">Nama Template</label><Input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="Contoh: Surat Balasan Disposisi" /></div>
              <div><label className="mb-1.5 block text-sm font-medium">Jenis</label>
                <Select value={form.jenis} onChange={(v) => setForm({ ...form, jenis: v as SuratTemplate["jenis"] })} options={[
                  { value: "SURAT_KELUAR", label: "Surat Keluar" },
                  { value: "DISPOSISI", label: "Disposisi" },
                  { value: "LAPORAN", label: "Laporan" },
                ]} />
              </div>
              <div><label className="mb-1.5 block text-sm font-medium">Deskripsi</label><Input value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} placeholder="Keterangan singkat" /></div>
              <div><label className="mb-1.5 block text-sm font-medium">Konten Template</label><Textarea value={form.konten} onChange={(e) => setForm({ ...form, konten: e.target.value })} className="min-h-[180px]" placeholder="Tulis isi template..." /></div>
              <div><label className="mb-1.5 block text-sm font-medium">Status</label>
                <Select value={form.aktif ? "AKTIF" : "NONAKTIF"} onChange={(v) => setForm({ ...form, aktif: v === "AKTIF" })} options={[{ value: "AKTIF", label: "Aktif" }, { value: "NONAKTIF", label: "Nonaktif" }]} />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave} className="gap-2 bg-[#0f2a4a] text-white hover:bg-[#163a63]"><Save className="h-4 w-4" /> Simpan</Button>
                {editingId && <Button variant="outline" onClick={reset}>Batal</Button>}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className={`border-border/60 ${canManage ? "xl:col-span-2" : "xl:col-span-3"}`}>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-sm font-semibold">Daftar Template</CardTitle>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari template..." className="sm:max-w-xs" />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? <div className="p-8 text-center text-sm text-muted-foreground">Memuat template...</div> : filtered.length === 0 ? <div className="p-6"><EmptyState icon={FileText} title="Belum ada template" description="Buat template untuk mempercepat pembuatan surat/disposisi." /></div> : (
              <div className="divide-y divide-border/60">
                {filtered.map((t) => (
                  <div key={t.id} className="p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">{t.nama}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${t.aktif ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{t.aktif ? "Aktif" : "Nonaktif"}</span>
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">{t.jenis}</span>
                        </div>
                        {t.deskripsi && <p className="mt-1 text-sm text-muted-foreground">{t.deskripsi}</p>}
                        <p className="mt-1 text-[11px] text-muted-foreground">Diperbarui: {formatDateTime(t.updatedAt)}</p>
                        <pre className="mt-3 max-h-32 overflow-auto whitespace-pre-wrap rounded-lg border border-border/60 bg-muted/20 p-3 text-xs text-foreground">{t.konten}</pre>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button variant="outline" size="sm" onClick={() => copyContent(t)} className="gap-1"><Copy className="h-3.5 w-3.5" /> Salin</Button>
                        {canManage && <Button variant="outline" size="sm" onClick={() => startEdit(t)}>Edit</Button>}
                        {canManage && <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(t)} className="text-muted-foreground hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }} title="Hapus template?" description="Template ini akan dihapus." confirmLabel="Hapus" variant="destructive" onConfirm={handleDelete} />
    </div>
  );
}
