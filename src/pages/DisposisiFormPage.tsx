import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Clock3, FileText, Info, Paperclip, Save, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { SIFAT_OPTIONS } from "@/constants";
import { sortUsersByHierarchy } from "@/lib/utils/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/useToast";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { validateFileSignature } from "@/lib/utils/disposisi";

export function DisposisiFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { users, createDisposisi, updateDisposisi, getDisposisiById } = useDapuk();
  const role = profile?.role ?? "PIC";

  const existing = useMemo(() => (id ? getDisposisiById(id) : undefined), [id, getDisposisiById]);
  const picUsers = sortUsersByHierarchy(users.filter((u) => u.role === "PIC" && u.isActive));

  // Guard
  useEffect(() => {
    // Pimpinan hanya membuat disposisi baru; perubahan parameter dilakukan Admin.
    if (role === "PIC" || (isEdit && role !== "ADMIN")) navigate("/disposisi", { replace: true });
  }, [role, isEdit, navigate]);

  const [nomorSurat, setNomorSurat] = useState("");
  const [tanggalSurat, setTanggalSurat] = useState(() => new Date().toISOString().slice(0, 10));
  const [asalSurat, setAsalSurat] = useState("");
  const [perihal, setPerihal] = useState("");
  const [isiDisposisi, setIsiDisposisi] = useState("");
  const [sifat, setSifat] = useState<(typeof SIFAT_OPTIONS)[number]>("Penting");
  const [picId, setPicId] = useState("");
  const [arahanTeknis, setArahanTeknis] = useState("");
  const [tenggatWaktu, setTenggatWaktu] = useState("");
  const [suratDasarFile, setSuratDasarFile] = useState<File | null>(null);
  const [suratDasarError, setSuratDasarError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Usulkan tenggat default (+3 hari) agar countdown langsung berjalan saat parameter diisi.
  useEffect(() => {
    if ((role !== "ADMIN" && role !== "PIMPINAN") || isEdit || tenggatWaktu) return;
    const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    setTenggatWaktu(local);
  }, [role, isEdit, tenggatWaktu]);

  useEffect(() => {
    if (existing) {
      setNomorSurat(existing.nomorSurat);
      setTanggalSurat(existing.tanggalSurat.slice(0, 10));
      setAsalSurat(existing.asalSurat);
      setPerihal(existing.perihal);
      setIsiDisposisi(existing.isiDisposisi);
      setSifat(existing.sifat);
      setPicId(existing.picId);
      setArahanTeknis(existing.arahanTeknis);
      setTenggatWaktu(toLocalInput(existing.tenggatWaktu));
    }
  }, [existing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isEdit && !existing) {
      setError("Disposisi belum tersedia untuk diubah.");
      return;
    }

    if (!nomorSurat.trim() || !asalSurat.trim() || !perihal.trim() || !isiDisposisi.trim()) {
      setError("Nomor surat, asal surat, perihal, dan isi disposisi wajib diisi.");
      return;
    }

    if (role !== "ADMIN" && role !== "PIMPINAN") {
      setError("Akun PIC tidak memiliki kewenangan membuat disposisi baru.");
      return;
    }
    if (!picId) {
      setError("Pilih PIC yang diusulkan untuk disposisi ini.");
      return;
    }

    // Admin wajib mengisi PIC, arahan, dan tenggat agar alur tindak lanjut berjalan.
    if (role === "ADMIN" && (!picId || !tenggatWaktu || !arahanTeknis.trim())) {
      setError("Sebagai Admin, PIC, arahan, dan tenggat waktu wajib diisi.");
      return;
    }

    if (suratDasarFile) {
      const validPdf = await validateFileSignature(suratDasarFile, ".pdf").catch(() => false);
      if (!validPdf) {
        setError("File surat dasar bukan PDF yang valid atau file rusak.");
        return;
      }
    }

    setSaving(true);
    try {
      if (isEdit && existing) {
        await updateDisposisi(existing.id, {
          nomorSurat: nomorSurat.trim(),
          tanggalSurat,
          asalSurat: asalSurat.trim(),
          perihal: perihal.trim(),
          isiDisposisi: isiDisposisi.trim(),
          sifat,
          picId: picId || "",
          arahanTeknis: arahanTeknis.trim(),
          tenggatWaktu: tenggatWaktu ? new Date(tenggatWaktu).toISOString() : existing.tenggatWaktu,
        });
        toast({ title: "Disposisi diperbarui", description: "Perubahan disposisi berhasil disimpan.", variant: "success" });
        navigate(`/disposisi/${existing.id}`);
        return;
      }

      const created = await createDisposisi({
        nomorSurat: nomorSurat.trim(),
        tanggalSurat,
        asalSurat: asalSurat.trim(),
        perihal: perihal.trim(),
        isiDisposisi: isiDisposisi.trim(),
        sifat,
        picId: picId || undefined,
        arahanTeknis: arahanTeknis.trim() || undefined,
        tenggatWaktu: tenggatWaktu ? new Date(tenggatWaktu).toISOString() : undefined,
        suratDasarFile,
      });
      toast({ title: "Disposisi dibuat", description: "Disposisi berhasil disimpan dan masuk ke alur tindak lanjut.", variant: "success" });
      navigate(`/disposisi/${created.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Disposisi gagal disimpan. Silakan coba kembali.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)} className="h-10 w-10 shrink-0" aria-label="Kembali">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <Button type="submit" form="disposisi-form" disabled={saving} className="h-10 gap-2 bg-primary px-4 text-primary-foreground hover:bg-primary/90">
          <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Disposisi"}
        </Button>
      </div>

      <form id="disposisi-form" onSubmit={handleSubmit} className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Informasi Surat / Sumber Disposisi</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">Nomor Surat <span className="text-red-500">*</span></label>
                <Input value={nomorSurat} onChange={(e) => setNomorSurat(e.target.value)} placeholder="Contoh: 005/123/405.30.08/2026" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">Tanggal Surat <span className="text-red-500">*</span></label>
                <DatePicker value={tanggalSurat} onChange={setTanggalSurat} aria-label="Tanggal surat" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">Asal Surat / Sumber <span className="text-red-500">*</span></label>
                <Input value={asalSurat} onChange={(e) => setAsalSurat(e.target.value)} placeholder="Contoh: Bupati Ponorogo / Sekretariat Daerah" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">Sifat</label>
                <Select
                  value={sifat}
                  onChange={(value) => setSifat(value as any)}
                  aria-label="Sifat surat"
                  options={SIFAT_OPTIONS.map((s) => ({ value: s, label: s }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-semibold text-foreground">Perihal <span className="text-red-500">*</span></label>
                <Input value={perihal} onChange={(e) => setPerihal(e.target.value)} placeholder="Perihal singkat disposisi" />
              </div>
              {!isEdit && (
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-semibold text-foreground">Surat Dasar Disposisi (PDF)</label>
                  <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="max-w-sm"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setSuratDasarError("");
                          if (!file) { setSuratDasarFile(null); return; }
                          const lower = file.name.toLowerCase();
                          if (!lower.endsWith(".pdf") || (file.type && file.type !== "application/pdf" && file.type !== "application/octet-stream")) {
                            setSuratDasarError("Format surat dasar harus PDF.");
                            e.target.value = "";
                            setSuratDasarFile(null);
                            return;
                          }
                          if (file.size <= 0 || file.size > 15 * 1024 * 1024) {
                            setSuratDasarError(`Ukuran PDF maksimal 15 MB. Ukuran file: ${(file.size / (1024 * 1024)).toFixed(2)} MB.`);
                            e.target.value = "";
                            setSuratDasarFile(null);
                            return;
                          }
                          setSuratDasarFile(file);
                        }}
                        aria-label="Upload surat dasar PDF"
                      />
                      {suratDasarFile && (
                        <Button type="button" variant="outline" size="sm" onClick={() => setSuratDasarFile(null)} className="gap-1.5">
                          <X className="h-4 w-4" /> Hapus File
                        </Button>
                      )}
                    </div>
                    {suratDasarFile ? (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{suratDasarFile.name}</p>
                          <p>{(suratDasarFile.size / (1024 * 1024)).toFixed(2)} MB • PDF</p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        <Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Opsional. Unggah PDF surat sumber/dasar disposisi (contoh: surat dari Sekretariat Daerah). Maksimal 15 MB.
                      </p>
                    )}
                    {suratDasarError && <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-300">{suratDasarError}</p>}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Isi Disposisi Pimpinan</CardTitle>
            </CardHeader>
            <CardContent>
              <label className="mb-1.5 block text-sm font-semibold text-foreground">Instruksi / Isi Disposisi <span className="text-red-500">*</span></label>
              <Textarea value={isiDisposisi} onChange={(e) => setIsiDisposisi(e.target.value)} placeholder="Tuliskan instruksi disposisi dari Pimpinan secara jelas..." className="min-h-[140px]" />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="overflow-hidden border-amber-200/80 bg-card dark:border-amber-900/60">
            <CardHeader className="border-b border-amber-200/60 bg-amber-50/50 pb-4 dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  <CalendarClock className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-sm font-semibold">Parameter Tindak Lanjut</CardTitle>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {role === "PIMPINAN"
                      ? "Pilih PIC dan isi arahan/tenggat bila tersedia. Jika belum diisi, Admin dapat melengkapi sebagai backup."
                      : "Tetapkan PIC, tenggat waktu, dan arahan pelaksanaan."}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">PIC Pelaksana <span className="text-red-500">*</span></label>
                <Select
                  value={picId}
                  onChange={setPicId}
                  placeholder="-- Pilih PIC --"
                  aria-label="PIC pelaksana"
                  options={picUsers.map((u) => ({ value: u.id, label: `${u.displayName} – ${u.jabatan}` }))}
                />
              </div>

              <>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-foreground">
                    Tenggat Waktu (Deadline) {role === "ADMIN" && <span className="text-red-500">*</span>}
                  </label>
                  <DatePicker value={tenggatWaktu} onChange={setTenggatWaktu} withTime aria-label="Tenggat waktu" />
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {[{label:"+1 hari",days:1},{label:"+3 hari",days:3},{label:"+7 hari",days:7}].map((p) => (
                      <button key={p.days} type="button" onClick={() => { const d=new Date(Date.now()+p.days*24*60*60*1000); const pad=(n:number)=>String(n).padStart(2,'0'); setTenggatWaktu(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`); }} className="rounded-lg border border-border/70 bg-background px-2 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-primary/40 hover:bg-accent">{p.label}</button>
                    ))}
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Sistem menghitung mundur dan menandai keterlambatan otomatis setelah tenggat terlewati.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-foreground">
                    Arahan Teknis {role === "ADMIN" && <span className="text-red-500">*</span>}
                  </label>
                  <Textarea
                    value={arahanTeknis}
                    onChange={(e) => setArahanTeknis(e.target.value)}
                    placeholder="Rincian arahan teknis untuk PIC..."
                    className="min-h-[100px]"
                    required={role === "ADMIN"}
                  />
                  {role === "PIMPINAN" && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Opsional. Jika belum diisi, Admin dapat melengkapi arahan teknis dan tenggat waktu sebagai backup.
                    </p>
                  )}
                </div>
              </>
            </CardContent>
          </Card>

          <div role="note" className="rounded-xl border border-sky-200/80 bg-sky-50/90 p-4 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-300" />
              <div>
                <p className="font-semibold">Alur setelah disimpan</p>
                <p className="mt-1 leading-relaxed">
                  Disposisi akan berstatus <span className="font-semibold">Belum Dibaca</span> (Merah) pada akun PIC. Saat PIC membuka disposisi, status otomatis menjadi <span className="font-semibold">Dibaca</span> (Biru).
                </p>
              </div>
            </div>
          </div>

          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">{error}</div>}

          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>Batal</Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function toLocalInput(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
