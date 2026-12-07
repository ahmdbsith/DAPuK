import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Send, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { SIFAT_OPTIONS } from "@/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/useToast";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

export function DisposisiFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { users, createDisposisi, updateDisposisi, getDisposisiById } = useDapuk();
  const role = profile?.role ?? "PIC";

  const existing = useMemo(() => (id ? getDisposisiById(id) : undefined), [id, getDisposisiById]);
  const picUsers = users.filter((u) => u.role === "PIC");

  // Guard
  useEffect(() => {
    if (role === "PIC") navigate("/disposisi", { replace: true });
  }, [role, navigate]);

  const [nomorSurat, setNomorSurat] = useState("");
  const [tanggalSurat, setTanggalSurat] = useState(() => new Date().toISOString().slice(0, 10));
  const [asalSurat, setAsalSurat] = useState("");
  const [perihal, setPerihal] = useState("");
  const [isiDisposisi, setIsiDisposisi] = useState("");
  const [sifat, setSifat] = useState<(typeof SIFAT_OPTIONS)[number]>("Penting");
  const [picId, setPicId] = useState("");
  const [arahanTeknis, setArahanTeknis] = useState("");
  const [tenggatWaktu, setTenggatWaktu] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Otomatis usulkan tenggat default (3 hari) untuk Admin agar countdown langsung berjalan.
  useEffect(() => {
    if (role !== "ADMIN" || isEdit || tenggatWaktu) return;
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

    if (!nomorSurat.trim() || !asalSurat.trim() || !perihal.trim() || !isiDisposisi.trim()) {
      setError("Nomor surat, asal surat, perihal, dan isi disposisi wajib diisi.");
      return;
    }

    if (role !== "ADMIN" && role !== "PIMPINAN") {
      setError("Akun PIC tidak memiliki kewenangan membuat disposisi baru.");
      return;
    }

    // Admin wajib tetapkan PIC + tenggat + arahan. Pimpinan cukup disposisi + pilih PIC (otomatis diteruskan ke Admin).
    if (role === "ADMIN" && (!picId || !tenggatWaktu)) {
      setError("Sebagai Admin, pilih PIC pelaksana dan tentukan tenggat waktu sebelum meneruskan disposisi.");
      return;
    }
    if (role === "ADMIN" && picId && !tenggatWaktu) {
      setError("Jika PIC dipilih, tenggat waktu wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && existing) {
        updateDisposisi(existing.id, {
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
      });
      toast({ title: "Disposisi dibuat", description: "Disposisi berhasil disimpan dan masuk ke alur tindak lanjut.", variant: "success" });
      navigate(`/disposisi/${created.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)} className="mt-0.5 shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {isEdit ? "Ubah Disposisi" : "Buat Disposisi Baru"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "PIMPINAN"
              ? "Input disposisi tugas prioritas. Disposisi akan masuk ke antrean Admin untuk diverifikasi dan diteruskan ke PIC."
              : "Buat atau verifikasi disposisi, tetapkan PIC pelaksana, arahan teknis, dan tenggat waktu."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-5 xl:grid-cols-3">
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
          <Card className="border-amber-200 bg-amber-50/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Parameter Tindak Lanjut {role === "PIMPINAN" ? "(diteruskan ke Admin)" : ""}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-foreground">PIC Pelaksana {(role === "ADMIN") && <span className="text-red-500">*</span>}</label>
                <Select
                  value={picId}
                  onChange={setPicId}
                  placeholder="-- Pilih PIC --"
                  aria-label="PIC pelaksana"
                  options={picUsers.map((u) => ({ value: u.id, label: `${u.displayName} – ${u.jabatan}` }))}
                />
                {role === "PIMPINAN" && <p className="mt-1 text-[11px] text-muted-foreground">Pimpinan dapat memilih PIC. Arahan teknis dan tenggat waktu ditetapkan oleh Admin.</p>}
              </div>

              {role === "ADMIN" ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-foreground">Tenggat Waktu (Deadline) <span className="text-red-500">*</span></label>
                    <DatePicker value={tenggatWaktu} onChange={setTenggatWaktu} withTime aria-label="Tenggat waktu" />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[{label:'+1 hari',days:1},{label:'+3 hari',days:3},{label:'+7 hari',days:7}].map((p) => (
                        <button key={p.days} type="button" onClick={() => { const d=new Date(Date.now()+p.days*24*60*60*1000); const pad=(n:number)=>String(n).padStart(2,'0'); setTenggatWaktu(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`); }} className="rounded-md border border-amber-200 bg-white px-2 py-1 text-[10px] font-semibold text-amber-800 hover:bg-amber-50">{p.label}</button>
                      ))}
                      <span className="self-center text-[10px] text-muted-foreground">(otomatis hitung mundur)</span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">Sistem menghitung mundur (countdown) dan menandai terlambat otomatis bila melewati tenggat.</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-foreground">Arahan Teknis</label>
                    <Textarea value={arahanTeknis} onChange={(e) => setArahanTeknis(e.target.value)} placeholder="Rincian arahan teknis untuk PIC..." className="min-h-[100px]" />
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                  Arahan teknis dan tenggat waktu akan diisi oleh Admin setelah disposisi diteruskan.
                </div>
              )}
            </CardContent>
          </Card>

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-800">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Alur setelah disimpan</p>
                <p className="mt-1 leading-relaxed">
                  Disposisi akan berstatus <span className="font-semibold">Belum Dibaca</span> (Merah) pada akun PIC. Saat PIC membuka disposisi, status otomatis menjadi <span className="font-semibold">Dibaca</span> (Biru).
                </p>
              </div>
            </div>
          </div>

          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>}

          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)}>Batal</Button>
            <Button type="submit" disabled={saving} className="flex-1 bg-[#0f2a4a] text-white hover:bg-[#163a63]">
              <Save className="mr-2 h-4 w-4" /> {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Disposisi"}
            </Button>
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
