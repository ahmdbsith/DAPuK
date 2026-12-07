import { useEffect, useMemo, useState } from "react";
import { canUseFirebase, fetchSuratKeluar, saveSuratKeluar, deleteSuratKeluar } from "@/services/dapukApi";
import { FilePlus2, Printer, Search, Send, Download, CheckCircle2, Trash2 } from "lucide-react";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils/format";
import { toast } from "@/hooks/useToast";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";

interface DraftSuratKeluar {
  id: string;
  disposisiId: string;
  nomorKeluar: string;
  tanggal: string;
  perihal: string;
  kepada: string;
  isiRingkas: string;
  status: "DRAFT" | "TERKIRIM";
  dibuatOleh: string;
  dibuatPada?: string;
  diperbaruiPada?: string;
}

const LS_KEY = "dapuk_surat_keluar_v1";

function isDraftSuratKeluar(value: unknown): value is DraftSuratKeluar {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<DraftSuratKeluar>;
  return typeof item.id === "string" && typeof item.disposisiId === "string" && typeof item.nomorKeluar === "string" &&
    typeof item.tanggal === "string" && typeof item.perihal === "string" && typeof item.kepada === "string" &&
    typeof item.isiRingkas === "string" && (item.status === "DRAFT" || item.status === "TERKIRIM") && typeof item.dibuatOleh === "string";
}

function loadDrafts(): DraftSuratKeluar[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDraftSuratKeluar).slice(0, 500) : [];
  } catch {
    return [];
  }
}

function nomorKeluarOtomatis(nomorAgenda: string, tanggal: string): string {
  const year = tanggal.slice(0, 4) || String(new Date().getFullYear());
  const seq = Math.abs(hashCode(nomorAgenda)) % 900 + 100;
  return `400/1.3.3.1/${seq}/${year}`;
}

function hashCode(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return h;
}

export function SuratKeluarPage() {
  const { visibleDisposisi } = useDapuk();
  const { user, profile } = useAuth();
  const [drafts, setDrafts] = useState<DraftSuratKeluar[]>(loadDrafts);

  useEffect(() => {
    if (!canUseFirebase()) return;
    let alive = true;
    fetchSuratKeluar<DraftSuratKeluar>().then((items) => {
      if (!alive || !Array.isArray(items)) return;
      if (items.length > 0) setDrafts(items.filter(isDraftSuratKeluar));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"SEMUA" | DraftSuratKeluar["status"]>("SEMUA");
  const [composing, setComposing] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [previewDraft, setPreviewDraft] = useState<DraftSuratKeluar | null>(null);
  const [historyDraft, setHistoryDraft] = useState<DraftSuratKeluar | null>(null);
  const [historyFilter, setHistoryFilter] = useState<"SEMUA" | "DRAFT" | "TERKIRIM">("SEMUA");
  const [auditExporting, setAuditExporting] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | { title: string; description: string; confirmLabel: string; variant?: "default" | "destructive"; action: () => void | Promise<void> }>(null);
  const [noteDraftId, setNoteDraftId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [historyNotes, setHistoryNotes] = useState<Record<string, string[]>>(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem("dapuk_surat_keluar_notes_v1") || "{}");
      if (!parsed || typeof parsed !== "object") return {};
      return Object.fromEntries(Object.entries(parsed as Record<string, unknown>).map(([key, value]) => [key, Array.isArray(value) ? value.filter((note): note is string => typeof note === "string").slice(-50) : []]));
    } catch { return {}; }
  });
  const [activeDisposisiId, setActiveDisposisiId] = useState("");
  const [form, setForm] = useState({ nomorKeluar: "", tanggal: "", kepada: "", isiRingkas: "" });
  const canManage = profile?.role === "ADMIN" || profile?.role === "PIMPINAN";

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(drafts.slice(0, 500))); } catch { /* storage penuh */ }
  }, [drafts]);

  useEffect(() => {
    try {
      const limited = Object.fromEntries(Object.entries(historyNotes).slice(-500).map(([key, notes]) => [key, notes.slice(-50)]));
      localStorage.setItem("dapuk_surat_keluar_notes_v1", JSON.stringify(limited));
    } catch { /* storage penuh */ }
  }, [historyNotes]);

  useEffect(() => {
    if (!composing && !previewDraft) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setComposing(false); setPreviewDraft(null); setHistoryDraft(null); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [composing]);

  const selesai = useMemo(
    () => visibleDisposisi.filter((d) => (canManage || d.picId === user?.uid) && (d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT")),
    [canManage, user?.uid, visibleDisposisi],
  );

  const scopedDrafts = useMemo(() => {
    if (canManage) return drafts;
    return drafts.filter((draft) => visibleDisposisi.some((disposisi) => disposisi.id === draft.disposisiId && disposisi.picId === user?.uid));
  }, [canManage, drafts, user?.uid, visibleDisposisi]);

  const suratSummary = useMemo(() => ({
    total: scopedDrafts.length,
    draft: scopedDrafts.filter((item) => item.status === "DRAFT").length,
    terkirim: scopedDrafts.filter((item) => item.status === "TERKIRIM").length,
  }), [scopedDrafts]);

  const filteredDrafts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return scopedDrafts.filter((d) => {
      const matchesQuery = !needle || [d.nomorKeluar, d.perihal, d.kepada].join(" ").toLowerCase().includes(needle);
      const matchesStatus = statusFilter === "SEMUA" || d.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [scopedDrafts, query, statusFilter]);

  const editDraft = (draft: DraftSuratKeluar) => {
    setEditingDraftId(draft.id);
    setActiveDisposisiId(draft.disposisiId);
    setForm({ nomorKeluar: draft.nomorKeluar, tanggal: draft.tanggal, kepada: draft.kepada, isiRingkas: draft.isiRingkas });
    setComposing(true);
  };

  const openCompose = (disposisiId: string) => {
    const d = visibleDisposisi.find((x) => x.id === disposisiId);
    if (!d) return;
    setEditingDraftId(null);
    setActiveDisposisiId(disposisiId);
    setForm({
      nomorKeluar: nomorKeluarOtomatis(d.nomorAgenda, d.tanggalSurat),
      tanggal: new Date().toISOString().slice(0, 10),
      kepada: `${d.picNama} – ${d.picJabatan}`,
      isiRingkas: `${d.perihal}. Tindak lanjut disposisi agenda ${d.nomorAgenda} dinyatakan ${d.status === "SELESAI_TEPAT" ? "selesai tepat waktu" : "selesai melewati tenggat"}.`,
    });
    setComposing(true);
  };

  const addHistoryNote = (draftId: string) => {
    if (!canManage) return;
    setNoteDraftId(draftId);
    setNoteText("");
  };

  const submitHistoryNote = () => {
    if (!noteDraftId || !noteText.trim()) return;
    setHistoryNotes((prev) => ({ ...prev, [noteDraftId]: [...(prev[noteDraftId] || []), `${new Date().toLocaleString("id-ID")} — ${user?.email || "Admin"}: ${noteText.trim()}`].slice(-50) }));
    toast({ title: "Catatan audit ditambahkan", description: "Catatan tersimpan untuk sesi ini.", variant: "success" });
    setNoteDraftId(null);
    setNoteText("");
  };

  const exportAllHistoryNotes = () => {
    if (auditExporting) return;
    setAuditExporting(true);
    const entries = scopedDrafts.flatMap((draft) => (historyNotes[draft.id] || []).map((note) => [draft.nomorKeluar, draft.perihal, draft.kepada, draft.status, note]));
    if (entries.length === 0) {
      toast({ title: "Tidak ada catatan", description: "Belum ada catatan audit yang dapat diekspor.", variant: "default" });
      setAuditExporting(false);
      return;
    }
    const esc = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [["Nomor Surat", "Perihal", "Kepada", "Status Surat", "Catatan Audit"], ...entries].map((row) => row.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `seluruh-audit-surat-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); window.setTimeout(() => { URL.revokeObjectURL(url); setAuditExporting(false); }, 1000);
  };

  const exportHistoryNotes = (draft: DraftSuratKeluar) => {
    const notes = historyNotes[draft.id] || [];
    if (notes.length === 0) {
      toast({ title: "Tidak ada catatan", description: "Surat ini belum memiliki catatan audit.", variant: "default" });
      return;
    }
    const csv = ["No,Catatan Audit", ...notes.map((note, index) => `${index + 1},"${note.replace(/"/g, '""')}"`)].join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `audit-${draft.nomorKeluar.replace(/[^a-zA-Z0-9_-]/g, "-")}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const clearHistoryNotes = (draftId: string) => {
    if (!canManage) return;
    setConfirmAction({
      title: "Hapus catatan audit?",
      description: "Seluruh catatan audit lokal untuk surat ini akan dihapus.",
      confirmLabel: "Hapus Catatan",
      variant: "destructive",
      action: () => {
        setHistoryNotes((prev) => { const next = { ...prev }; delete next[draftId]; return next; });
        toast({ title: "Catatan audit dihapus", description: "Catatan lokal surat telah dibersihkan.", variant: "default" });
      },
    });
  };

  const removeDraft = (id: string) => {
    if (!canManage) return;
    setConfirmAction({
      title: "Hapus surat keluar?",
      description: "Surat keluar ini akan dihapus dari register lokal.",
      confirmLabel: "Hapus Surat",
      variant: "destructive",
      action: () => {
        setDrafts((prev) => prev.filter((item) => item.id !== id));
        if (canUseFirebase()) { void deleteSuratKeluar(id).catch(() => {}); }
        toast({ title: "Register diperbarui", description: "Surat keluar dihapus dari daftar.", variant: "default" });
      },
    });
  };

  const saveDraft = (status: DraftSuratKeluar["status"]) => {
    const d = visibleDisposisi.find((x) => x.id === activeDisposisiId);
    if (!d) return;
    const nomorKeluar = form.nomorKeluar.trim();
    const kepada = form.kepada.trim();
    const isiRingkas = form.isiRingkas.trim();
    if (!nomorKeluar || !kepada || !form.tanggal) {
      toast({ title: "Data belum lengkap", description: "Nomor surat, tanggal, dan tujuan wajib diisi.", variant: "destructive" });
      return;
    }
    if (nomorKeluar.length > 120 || kepada.length > 200 || isiRingkas.length > 2000) {
      toast({ title: "Data terlalu panjang", description: "Nomor maksimal 120, tujuan 200, dan isi ringkas 2.000 karakter.", variant: "destructive" });
      return;
    }
    const parsedDate = new Date(`${form.tanggal}T00:00:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      toast({ title: "Tanggal tidak valid", description: "Pilih tanggal surat yang benar.", variant: "destructive" });
      return;
    }
    const duplicateNumber = drafts.some((item) => item.nomorKeluar.toLowerCase() === nomorKeluar.toLowerCase() && item.id !== editingDraftId);
    if (duplicateNumber) {
      toast({ title: "Nomor surat sudah digunakan", description: "Gunakan nomor surat yang berbeda pada register.", variant: "destructive" });
      return;
    }
    const doSave = () => {
      const entry: DraftSuratKeluar = {
        id: editingDraftId || `sk-${Date.now().toString(36)}`,
        disposisiId: d.id,
        nomorKeluar,
        tanggal: form.tanggal,
        perihal: d.perihal,
        kepada,
        isiRingkas,
        status,
        dibuatOleh: editingDraftId ? (drafts.find((item) => item.id === editingDraftId)?.dibuatOleh || user?.email || "Admin") : (user?.email || "Admin"),
        dibuatPada: editingDraftId ? drafts.find((item) => item.id === editingDraftId)?.dibuatPada : new Date().toISOString(),
        diperbaruiPada: new Date().toISOString(),
      };
      setDrafts((prev) => editingDraftId ? prev.map((item) => item.id === editingDraftId ? entry : item) : [entry, ...prev]);
      if (canUseFirebase()) { void saveSuratKeluar(entry).catch(() => {}); }
      setEditingDraftId(null);
      setComposing(false);
      toast({ title: status === "TERKIRIM" ? "Surat keluar terkirim" : "Draft tersimpan", description: "Register surat keluar telah diperbarui.", variant: "success" });
    };
    if (status === "TERKIRIM") {
      setConfirmAction({ title: "Tandai surat sebagai terkirim?", description: "Setelah disimpan sebagai terkirim, surat tidak dapat diedit.", confirmLabel: "Ya, Tandai Terkirim", variant: "default", action: doSave });
      return;
    }
    doSave();
  };

  const exportCsv = () => {
    if (filteredDrafts.length === 0) {
      toast({ title: "Tidak ada data", description: "Filter saat ini tidak menghasilkan surat untuk diekspor.", variant: "default" });
      return;
    }
    const rows = filteredDrafts.map((d, i) => [i + 1, d.nomorKeluar, d.tanggal, d.perihal, d.kepada, d.status, d.dibuatOleh]);
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [["No", "Nomor Keluar", "Tanggal", "Perihal", "Kepada", "Status", "Dibuat Oleh"], ...rows]
      .map((r) => r.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `register-surat-keluar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Tata Naskah Dinas</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Surat Keluar & Balasan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Susun naskah keluar dari disposisi yang telah selesai dilaksanakan oleh PIC.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv} className="gap-2">
            <Download className="h-4 w-4" /> CSV Register
          </Button>
          {canManage && <Button variant="outline" onClick={exportAllHistoryNotes} disabled={auditExporting} className="gap-2"><Download className="h-4 w-4" /> {auditExporting ? "Menyiapkan…" : "Export Audit"}</Button>}
          <Button variant="outline" onClick={() => window.print()} className="gap-2">
            <Printer className="h-4 w-4" /> Cetak
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total surat</p><p className="mt-1 text-2xl font-extrabold">{suratSummary.total}</p><p className="text-xs text-muted-foreground">Register aktif</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Draft</p><p className="mt-1 text-2xl font-extrabold text-amber-600">{suratSummary.draft}</p><p className="text-xs text-muted-foreground">Menunggu penerbitan</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Terkirim</p><p className="mt-1 text-2xl font-extrabold text-emerald-600">{suratSummary.terkirim}</p><p className="text-xs text-muted-foreground">Naskah telah diterbitkan</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Send className="h-4 w-4 text-primary" /> Register Surat Keluar
            </CardTitle>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nomor, perihal…" className="pl-9" />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Filter status surat"
                  value={statusFilter}
                  onChange={(value) => setStatusFilter(value as "SEMUA" | DraftSuratKeluar["status"])}
                  options={[
                    { value: "SEMUA", label: "Semua status" },
                    { value: "DRAFT", label: "Draft" },
                    { value: "TERKIRIM", label: "Terkirim" },
                  ]}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Nomor Keluar</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Perihal</th>
                  <th className="px-4 py-3">Kepada</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDrafts.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{d.nomorKeluar}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(d.tanggal)}</td>
                    <td className="min-w-[220px] px-4 py-3">{d.perihal}</td>
                    <td className="px-4 py-3">{d.kepada}</td>
                    <td className="px-4 py-3">
                      <Badge variant={d.status === "TERKIRIM" ? "success" : "secondary"}>
                        {d.status === "TERKIRIM" ? "Terkirim" : "Draft"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setPreviewDraft(d)}>Lihat</Button>
                        <Button size="sm" variant="ghost" onClick={() => setHistoryDraft(d)}>Riwayat</Button>
                        {canManage && d.status === "DRAFT" && <Button size="sm" variant="ghost" onClick={() => editDraft(d)}>Edit</Button>}
                        <Button size="sm" variant="ghost" onClick={() => window.print()}>Cetak</Button>
                        {canManage && <Button size="sm" variant="ghost" onClick={() => removeDraft(d.id)} aria-label={`Hapus ${d.nomorKeluar}`} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredDrafts.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">
              Tidak ada surat yang sesuai pencarian atau filter status.
            </div>
          )}
          <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
            Menampilkan {filteredDrafts.length} dari {scopedDrafts.length} surat
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FilePlus2 className="h-4 w-4 text-primary" /> Disposisi Selesai – Siap Diterbitkan
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Agenda</th>
                  <th className="px-4 py-3">Perihal</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Status Akhir</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {selesai.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{d.nomorAgenda}</td>
                    <td className="min-w-[220px] px-4 py-3">{d.perihal}</td>
                    <td className="px-4 py-3">{d.picNama}</td>
                    <td className="px-4 py-3">
                      <Badge variant={d.status === "SELESAI_TEPAT" ? "success" : "warning"}>
                        {d.status === "SELESAI_TEPAT" ? "Selesai Tepat Waktu" : "Selesai Terlambat"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage ? <Button size="sm" onClick={() => openCompose(d.id)} className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Terbitkan Naskah
                      </Button> : <span className="text-xs text-muted-foreground">Informasi</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selesai.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">Belum ada disposisi berstatus selesai.</div>
          )}
        </CardContent>
      </Card>

      {historyDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Riwayat surat keluar" onClick={() => setHistoryDraft(null)}>
          <div className="w-full max-w-md rounded-2xl bg-background p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-primary">Audit Naskah Dinas</p><h2 className="mt-1 text-lg font-bold">Riwayat Surat</h2></div><button type="button" onClick={() => setHistoryDraft(null)} className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted">Tutup</button></div>
            <div className="mt-5 flex gap-2 rounded-lg bg-muted/50 p-2 text-xs"><button type="button" onClick={() => setHistoryFilter("SEMUA")} className={historyFilter === "SEMUA" ? "rounded bg-background px-2 py-1 font-semibold shadow-sm" : "px-2 py-1 text-muted-foreground"}>Semua</button><button type="button" onClick={() => setHistoryFilter("DRAFT")} className={historyFilter === "DRAFT" ? "rounded bg-background px-2 py-1 font-semibold shadow-sm" : "px-2 py-1 text-muted-foreground"}>Draft</button><button type="button" onClick={() => setHistoryFilter("TERKIRIM")} className={historyFilter === "TERKIRIM" ? "rounded bg-background px-2 py-1 font-semibold shadow-sm" : "px-2 py-1 text-muted-foreground"}>Terkirim</button></div>
            <div className="mt-5 space-y-3 border-l-2 border-primary/30 pl-4 text-sm"><div><p className="font-semibold">Draft dibuat</p><p className="text-xs text-muted-foreground">Oleh {historyDraft.dibuatOleh}{historyDraft.dibuatPada ? ` • ${formatDate(historyDraft.dibuatPada)}` : ""}</p></div><div><p className="font-semibold">Status saat ini</p><Badge variant={historyDraft.status === "TERKIRIM" ? "success" : "secondary"}>{historyDraft.status === "TERKIRIM" ? "Terkirim" : "Draft"}</Badge></div><div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">Filter riwayat aktif: <span className="font-semibold text-foreground">{historyFilter === "SEMUA" ? "Semua status" : historyFilter === "DRAFT" ? "Draft" : "Terkirim"}</span></div><div><p className="font-semibold">Nomor register</p><p className="text-muted-foreground">{historyDraft.nomorKeluar}</p></div><div><p className="font-semibold">Terakhir diperbarui</p><p className="text-muted-foreground">{historyDraft.diperbaruiPada ? formatDate(historyDraft.diperbaruiPada) : "Belum tersedia"}</p></div><div><p className="font-semibold">Disposisi sumber</p><p className="text-muted-foreground">{historyDraft.disposisiId}</p></div>{(historyNotes[historyDraft.id] || []).length > 0 && <div><p className="font-semibold">Catatan audit</p><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{historyNotes[historyDraft.id].map((note) => <li key={note} className="rounded bg-muted/50 p-2">{note}</li>)}</ul></div>}<div className="flex flex-wrap gap-2 pt-2">{canManage && <><Button size="sm" variant="outline" onClick={() => addHistoryNote(historyDraft.id)}>Tambah catatan</Button>{(historyNotes[historyDraft.id] || []).length > 0 && <><Button size="sm" variant="outline" onClick={() => exportHistoryNotes(historyDraft)}>Export audit</Button><Button size="sm" variant="ghost" onClick={() => clearHistoryNotes(historyDraft.id)} className="text-destructive hover:text-destructive">Bersihkan catatan</Button></>}</>}</div></div>
          </div>
        </div>
      )}

      {previewDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau surat keluar" onClick={() => setPreviewDraft(null)}>
          <div className="w-full max-w-2xl rounded-2xl bg-white p-8 text-slate-900 shadow-2xl print:shadow-none" onClick={(event) => event.stopPropagation()}>
            <div className="border-b-2 border-slate-900 pb-4 text-center">
              <p className="text-sm font-bold uppercase tracking-[0.2em]">Pemerintah Kabupaten Ponorogo</p>
              <p className="text-lg font-extrabold uppercase">Kecamatan Sampung</p>
              <p className="mt-1 text-xs">Jalan Raya Sampung – Ponorogo</p>
            </div>
            <div className="mt-6 flex justify-between text-sm"><span>Nomor: {previewDraft.nomorKeluar}</span><span>{formatDate(previewDraft.tanggal)}</span></div>
            <h3 className="mt-8 text-center text-base font-bold uppercase underline">{previewDraft.perihal}</h3>
            <p className="mt-6 text-sm">Kepada Yth.</p><p className="font-semibold">{previewDraft.kepada}</p>
            <p className="mt-6 whitespace-pre-wrap text-sm leading-7">{previewDraft.isiRingkas || "Dengan hormat, bersama ini kami sampaikan tindak lanjut atas disposisi terkait."}</p>
            <div className="mt-10 flex justify-end"><div className="w-48 text-center text-sm"><p>Sampung, {formatDate(previewDraft.tanggal)}</p><p className="mt-16 font-semibold">Kecamatan Sampung</p></div></div>
            <div className="mt-6 flex justify-end gap-2 border-t pt-4 print:hidden"><Button variant="outline" onClick={() => setPreviewDraft(null)}>Tutup</Button><Button onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" /> Cetak Naskah</Button></div>
          </div>
        </div>
      )}

      {composing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Susun surat keluar" onClick={() => setComposing(false)}>
          <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-background p-5 shadow-xl sm:max-w-lg sm:rounded-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Naskah dinas</span>
              <button type="button" onClick={() => setComposing(false)} className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted" aria-label="Tutup dialog">Tutup</button>
            </div>
            <h2 className="text-lg font-bold">{editingDraftId ? "Edit Draft Surat Keluar" : "Susun Naskah Surat Keluar"}</h2>
            <p className="mt-1 text-xs text-muted-foreground">Nomor, tanggal, dan ringkasan dapat disesuaikan sebelum diterbitkan.</p>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-semibold">
                Nomor Surat
                <Input value={form.nomorKeluar} onChange={(e) => setForm({ ...form, nomorKeluar: e.target.value })} className="mt-1" />
              </label>
              <label className="block text-xs font-semibold">
                Tanggal
                <div className="mt-1"><DatePicker value={form.tanggal} onChange={(v) => setForm({ ...form, tanggal: v })} aria-label="Tanggal surat keluar" max="9999-12-31" /></div>
              </label>
              <label className="block text-xs font-semibold">
                Kepada
                <Input value={form.kepada} onChange={(e) => setForm({ ...form, kepada: e.target.value })} className="mt-1" />
              </label>
              <label className="block text-xs font-semibold">
                Isi Ringkas
                <Textarea rows={4} value={form.isiRingkas} onChange={(e) => setForm({ ...form, isiRingkas: e.target.value })} className="mt-1" />
              </label>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setComposing(false)}>Batal</Button>
              <Button variant="secondary" onClick={() => saveDraft("DRAFT")}>Simpan Draft</Button>
              <Button onClick={() => saveDraft("TERKIRIM")} className="gap-1">
                <Send className="h-4 w-4" /> Tandai Terkirim
              </Button>
            </div>
          </div>
        </div>
      )}
      <Dialog open={!!noteDraftId} onOpenChange={(open) => { if (!open) { setNoteDraftId(null); setNoteText(""); } }}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Catatan Audit Surat</DialogTitle>
            <DialogDescription>Tambahkan catatan audit untuk surat keluar ini.</DialogDescription>
          </DialogHeader>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Catatan</label>
            <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Tulis catatan audit..." className="min-h-[100px]" />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => { setNoteDraftId(null); setNoteText(""); }}>Batal</Button>
            <Button onClick={submitHistoryNote} disabled={!noteText.trim()} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">Simpan Catatan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => { if (!open) setConfirmAction(null); }}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel}
        variant={confirmAction?.variant}
        onConfirm={async () => { const action = confirmAction?.action; setConfirmAction(null); await action?.(); }}
      />
    </div>
  );
}
