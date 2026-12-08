import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Clock, User, FileText, Upload, CheckCircle2, AlertTriangle,
  PlayCircle, Save, ShieldCheck, CalendarClock, Paperclip, XCircle, Printer,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES, SIFAT_BADGE_CLASSES, ROLE_LABELS } from "@/constants";
import type { DisposisiStatus } from "@/types";
import { formatDate, formatDateTime, formatCountdown, formatRelative } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/useToast";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { Info } from "@/components/disposisi-detail/InfoRow";
import { toLocalInput, sanitizeUploadName, validateFileSignature } from "@/lib/utils/disposisi";
import { sortUsersByHierarchy } from "@/lib/utils/user";
import { FileViewer } from "@/components/shared/FileViewer";

function StatusBadge({ status }: { status: DisposisiStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${STATUS_BADGE_CLASSES[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function DisposisiDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const {
    getDisposisiById, users, activities,
    markAsRead, startProcess, updateProgress, uploadBuktiAndComplete, verifyAndAssign, completeMissingParameters, verifyReport,
  } = useDapuk();

  const d = getDisposisiById(id || "");
  const role = profile?.role ?? "PIC";
  const isPicOwner = role === "PIC" && d?.picId === profile?.id;
  const canManage = role === "ADMIN";

  // Local form state for PIC
  const [progressVal, setProgressVal] = useState<number>(d?.progress ?? 0);
  const [kendalaVal, setKendalaVal] = useState<string>(d?.kendala ?? "");
  const [saveMsg, setSaveMsg] = useState<string>("");
  const [saveErr, setSaveErr] = useState<string>("");
  const [uploadErr, setUploadErr] = useState<string>("");
  const [uploadOk, setUploadOk] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSuratDasarOpen, setPreviewSuratDasarOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Admin assignment form
  const [assignPic, setAssignPic] = useState(d?.picId ?? "");
  const [assignArahan, setAssignArahan] = useState(d?.arahanTeknis ?? "");
  const [assignDeadline, setAssignDeadline] = useState(() => toLocalInput(d?.tenggatWaktu));
  const [assignCatatan, setAssignCatatan] = useState(d?.catatanAdmin ?? "");
  const [assignMsg, setAssignMsg] = useState("");
  const [assignError, setAssignError] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const feedbackTimers = useRef<number[]>([]);

  useEffect(() => () => {
    feedbackTimers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (d) {
      setProgressVal(d.progress);
      setKendalaVal(d.kendala);
      setAssignPic(d.picId);
      setAssignArahan(d.arahanTeknis);
      const local = toLocalInput(d.tenggatWaktu);
      // Usulkan +3 hari untuk Admin atau Pimpinan saat tenggat belum diisi.
      if (!local && (role === "ADMIN" || (role === "PIMPINAN" && !d.tenggatWaktu && !d.diverifikasiAdminId))) {
        const dt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        const pad = (n: number) => String(n).padStart(2, "0");
        setAssignDeadline(`${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`);
      } else {
        setAssignDeadline(local);
      }
      setAssignCatatan(d.catatanAdmin);
    }
  }, [d?.id]); // eslint-disable-line

  // Auto mark as read when PIC owner opens
  useEffect(() => {
    if (d && isPicOwner && d.status === "BELUM_DIBACA") {
      markAsRead(d.id);
    }
  }, [d?.id, d?.status, isPicOwner, markAsRead]);

  const relatedActivities = useMemo(() => {
    if (!d) return [];
    return activities.filter((a) => a.disposisiId === d.id).slice(0, 20);
  }, [activities, d]);

  if (!d) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <FileText className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Disposisi tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Data disposisi mungkin telah dihapus atau tautan tidak valid.</p>
        <Button className="mt-5" onClick={() => navigate("/disposisi")}>Kembali ke daftar</Button>
      </div>
    );
  }

  // Access guard for PIC (only own)
  if (role === "PIC" && d.picId !== profile?.id) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
          <ShieldCheck className="h-6 w-6 text-red-600" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Akses dibatasi</h1>
        <p className="mt-2 text-sm text-muted-foreground">Anda hanya dapat melihat disposisi yang ditugaskan kepada Anda.</p>
        <Button className="mt-5" onClick={() => navigate("/disposisi")}>Kembali ke daftar</Button>
      </div>
    );
  }

  const cd = formatCountdown(d.tenggatWaktu);
  const isDone = d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT";
  const isOverdue = d.status === "BELUM_SELESAI";
  const canPimpinanComplete = role === "PIMPINAN"
    && !d.diverifikasiAdminId
    && d.status === "BELUM_DIBACA"
    && d.progress === 0
    && !d.buktiPelaporan
    && !!d.picId
    && (!d.arahanTeknis.trim() || !d.tenggatWaktu);

  const handleStart = async () => {
    setSaveErr("");
    try {
      await startProcess(d.id);
      setSaveMsg("Status diubah menjadi Proses Tindak Lanjut.");
      toast({ title: "Status diperbarui", description: "Disposisi masuk ke tahap Proses Tindak Lanjut.", variant: "success" });
      feedbackTimers.current.push(window.setTimeout(() => setSaveMsg(""), 2500));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Status gagal diperbarui.";
      setSaveErr(message);
      toast({ title: "Gagal memulai tindak lanjut", description: message, variant: "destructive" });
    }
  };

  const handleSaveProgress = async () => {
    setSaveErr("");
    setSaveMsg("");
    if (d.status !== "PROSES" && !isOverdue) {
      setSaveErr("Progress hanya dapat diperbarui saat status Proses Tindak Lanjut atau Belum Selesai.");
      return;
    }
    try {
      await updateProgress(d.id, progressVal, kendalaVal);
      setSaveMsg("Progress dan kendala berhasil disimpan.");
      toast({ title: "Progress disimpan", description: `Capaian diperbarui menjadi ${Math.min(progressVal, 99)}%.`, variant: "success" });
      feedbackTimers.current.push(window.setTimeout(() => setSaveMsg(""), 2500));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Progress gagal disimpan.";
      setSaveErr(message);
      toast({ title: "Gagal menyimpan progress", description: message, variant: "destructive" });
    }
  };

  const handleUpload = async (file: File | null) => {
    setUploadErr("");
    setUploadOk("");
    if (!file) return;
    if (d.status !== "PROSES" && !isOverdue) {
      setUploadErr("Bukti pelaporan hanya dapat diunggah saat status Proses Tindak Lanjut atau Belum Selesai.");
      return;
    }
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"];
    const safeName = sanitizeUploadName(file.name);
    const maxSize = 15 * 1024 * 1024;
    const lower = file.name.toLowerCase();
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    if (lower.includes("..") || /[\\/]/.test(file.name)) {
      setUploadErr("Nama file tidak valid.");
      return;
    }
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      setUploadErr("Format file tidak didukung. Gunakan PDF, JPG, PNG, DOC, atau DOCX.");
      return;
    }
    if (file.size === 0) {
      setUploadErr("File kosong atau gagal dibaca. Silakan pilih ulang file.");
      return;
    }
    if (file.size > maxSize) {
      setUploadErr(`Ukuran file melebihi batas 15 MB. Ukuran file Anda: ${sizeMb} MB.`);
      return;
    }
    if (!isCloudinaryConfigured) {
      setUploadErr("Cloudinary belum dikonfigurasi. Hubungi Administrator.");
      return;
    }
    const mimeByExtension: Record<string, string[]> = {
      ".pdf": ["application/pdf"],
      ".jpg": ["image/jpeg"], ".jpeg": ["image/jpeg"], ".png": ["image/png"],
      ".doc": ["application/msword"], ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    };
    const extension = allowed.find((ext) => lower.endsWith(ext))!;
    if (file.type && file.type !== "application/octet-stream" && !mimeByExtension[extension].includes(file.type)) {
      setUploadErr("Tipe MIME file tidak sesuai dengan ekstensi file.");
      return;
    }
    const resolvedType = file.type && file.type !== "application/octet-stream"
      ? file.type
      : mimeByExtension[extension][0] || "application/octet-stream";
    const signatureValid = await validateFileSignature(file, extension);
    if (!signatureValid) {
      setUploadErr("Isi file tidak sesuai dengan format yang dipilih atau file rusak.");
      return;
    }
    setUploading(true);
    setUploadProgress(10);
    try {
      setUploadProgress(45);
      const res = await uploadBuktiAndComplete(d.id, {
        name: safeName,
        type: resolvedType,
        size: file.size,
        fileObj: file,
      });
      setUploadProgress(90);
      if (!res.ok) {
        setUploadErr(res.error || "Gagal mengunggah bukti.");
        toast({ title: "Gagal mengunggah bukti", description: res.error || "Terjadi kesalahan.", variant: "destructive" });
      } else {
        setUploadOk("Bukti pelaporan berhasil diunggah. Status disposisi diperbarui otomatis.");
        toast({ title: "Bukti pelaporan diterima", description: "Status disposisi diperbarui otomatis oleh sistem.", variant: "success" });
        if (fileRef.current) fileRef.current.value = "";
      }
    } finally {
      setUploadProgress(100);
      setUploading(false);
      window.setTimeout(() => setUploadProgress(0), 500);
    }
  };

  const handleAssign = async () => {
    setAssignMsg("");
    setAssignError("");
    if (canManage && !assignPic) { setAssignMsg("Pilih PIC pelaksana terlebih dahulu."); setAssignError("required"); return; }
    if ((canManage || !d.tenggatWaktu) && !assignDeadline) { setAssignMsg("Tentukan tenggat waktu."); setAssignError("required"); return; }
    if ((canManage || !d.arahanTeknis.trim()) && !assignArahan.trim()) { setAssignMsg("Isi arahan teknis untuk PIC."); setAssignError("required"); return; }
    try {
      if (canManage) {
        await verifyAndAssign(d.id, {
          picId: assignPic,
          arahanTeknis: assignArahan,
          tenggatWaktu: new Date(assignDeadline).toISOString(),
          catatanAdmin: assignCatatan,
        });
        setAssignMsg("Parameter tindak lanjut berhasil disimpan.");
        toast({ title: "Parameter disimpan", description: "PIC, arahan teknis, dan tenggat waktu berhasil diperbarui.", variant: "success" });
      } else {
        await completeMissingParameters(d.id, {
          ...(!d.arahanTeknis.trim() ? { arahanTeknis: assignArahan } : {}),
          ...(!d.tenggatWaktu ? { tenggatWaktu: new Date(assignDeadline).toISOString() } : {}),
        });
        setAssignMsg("Parameter yang kosong berhasil dilengkapi.");
        toast({ title: "Parameter dilengkapi", description: "Disposisi telah diteruskan kepada PIC yang ditetapkan.", variant: "success" });
      }
      feedbackTimers.current.push(window.setTimeout(() => setAssignMsg(""), 2500));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Parameter tindak lanjut gagal disimpan.";
      setAssignMsg(message);
      setAssignError(message);
      toast({ title: "Gagal menyimpan parameter", description: message, variant: "destructive" });
    }
  };

  const picUsers = sortUsersByHierarchy(users.filter((u) => u.role === "PIC" && u.isActive !== false));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate("/disposisi")} className="mt-0.5 shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Detail Disposisi</p>
              <span className="text-xs text-muted-foreground">•</span>
              <p className="text-xs font-medium text-muted-foreground">{d.nomorAgenda}</p>
            </div>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{d.perihal}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={d.status} />
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${SIFAT_BADGE_CLASSES[d.sifat] || ""}`}>{d.sifat}</span>
              {d.buktiPelaporan && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/60">
                  <CheckCircle2 className="h-3 w-3" /> Bukti terunggah
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          {canManage && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/disposisi/${d.id}/edit`)} className="print:hidden">
              Ubah
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => window.print()} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" /> Cetak
          </Button>
          <div className={`rounded-xl border px-4 py-3 ${
            isDone ? (d.status === "SELESAI_TEPAT" ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/25" : "border-orange-200 bg-orange-50 dark:border-orange-900/60 dark:bg-orange-950/25") :
            isOverdue || cd.isOverdue ? "border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/25" : "border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/25"
          }`}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Tenggat Waktu</p>
            <p className="mt-1 text-sm font-bold text-foreground">{d.tenggatWaktu ? `${formatDate(d.tenggatWaktu, "dd MMM yyyy, HH:mm")} WIB` : "Belum ditetapkan"}</p>
            <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${
              d.status === "SELESAI_TEPAT" ? "text-emerald-700 dark:text-emerald-300" :
              isOverdue || cd.isOverdue || d.status === "SELESAI_TERLAMBAT" ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"
            }`}>
              <Clock className="h-3.5 w-3.5" />
              {isDone ? (d.status === "SELESAI_TEPAT" ? "Selesai tepat waktu" : "Selesai melewati tenggat") :
               isOverdue ? "Tenggat telah lewat" : cd.text}
            </p>
          </div>
        </div>
      </div>

      {/* Pending admin parameter banner */}
      {canManage && !d.diverifikasiAdminId && d.status === "BELUM_DIBACA" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
          <div>
            <p className="font-semibold">Menunggu verifikasi/parameter Admin</p>
            <p className="mt-0.5 text-sm text-amber-800 dark:text-amber-200">
              {(!d.picId || !d.tenggatWaktu || !d.arahanTeknis.trim())
                ? "Disposisi ini perlu dilengkapi PIC, arahan teknis, dan tenggat waktu agar alur berjalan dan countdown aktif."
                : "Parameter awal sudah ada. Admin tetap perlu menyimpan/verifikasi parameter agar disposisi resmi diteruskan ke PIC."}
            </p>
          </div>
        </div>
      )}

      {/* Overdue banner */}
      {isOverdue && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Disposisi Belum Selesai (Melewati Tenggat)</p>
            <p className="mt-0.5 text-sm text-red-700 dark:text-red-300">Tenggat waktu telah terlewati dan bukti pelaporan belum diunggah. Status diubah otomatis oleh sistem menjadi <span className="font-semibold">Belum Selesai</span>.</p>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Left: main info */}
        <div className="space-y-5 xl:col-span-2">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Informasi Disposisi</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info label="Nomor Agenda" value={d.nomorAgenda} />
              <Info label="Nomor Surat" value={d.nomorSurat} />
              <Info label="Tanggal Surat" value={formatDate(d.tanggalSurat, "dd MMMM yyyy")} />
              <Info label="Tanggal Disposisi" value={formatDateTime(d.tanggalDisposisi)} />
              <Info label="Asal Surat" value={d.asalSurat} />
              <Info label="Sifat" value={d.sifat} />
              <div className="sm:col-span-2">
                <Info label="Isi Disposisi (dari Pimpinan)" value={d.isiDisposisi} multiline />
              </div>
              <div className="sm:col-span-2">
                <Info label="Arahan Teknis" value={d.arahanTeknis || "-"} multiline />
              </div>
              {d.catatanAdmin && (
                <div className="sm:col-span-2">
                  <Info label="Catatan Admin" value={d.catatanAdmin} multiline />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Penugasan & Pelacakan</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info label="Diberikan oleh" value={d.dibuatOlehNama} sub={ROLE_LABELS[d.dibuatOlehRole]} />
              <Info label="Diverifikasi oleh" value={d.diverifikasiAdminNama || "Belum diverifikasi"} />
              <Info label="PIC Pelaksana" value={d.picNama || "(Belum ditetapkan)"} sub={d.picId ? d.picJabatan : "Menunggu penetapan Admin"} />
              <Info label="Tenggat Waktu" value={formatDateTime(d.tenggatWaktu)} />
              <Info label="Dibaca pada" value={d.dibacaAt ? formatDateTime(d.dibacaAt) : "-"} />
              <Info label="Mulai diproses" value={d.diprosesAt ? formatDateTime(d.diprosesAt) : "-"} />
              <Info label="Selesai pada" value={d.selesaiAt ? formatDateTime(d.selesaiAt) : "-"} />
              <Info label="Pembaruan terakhir" value={formatDateTime(d.updatedAt)} />
            </CardContent>
          </Card>

          {/* PIC Action Panel */}
          {isPicOwner && (
            <Card className="border-sky-200 bg-sky-50/30 dark:border-sky-900/60 dark:bg-sky-950/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-sky-900 dark:text-sky-200">
                  <PlayCircle className="h-4 w-4" /> Panel Tindak Lanjut PIC
                </CardTitle>
                <p className="text-xs text-muted-foreground">Kelola status, progress, kendala, dan bukti pelaporan disposisi ini.</p>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Step 1: read status info */}
                {d.status === "BELUM_DIBACA" && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
                    Disposisi ini otomatis ditandai <span className="font-semibold">Dibaca</span> karena Anda telah membuka halamannya.
                  </div>
                )}

                {/* Step 2: start process */}
                {(d.status === "DIBACA" || d.status === "BELUM_DIBACA") && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Mulai tindak lanjuti disposisi ini?</p>
                    <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">Status akan berubah menjadi <span className="font-semibold">Proses Tindak Lanjut</span> (Kuning).</p>
                    <Button onClick={handleStart} className="mt-3 bg-amber-500 text-white hover:bg-amber-600">
                      <PlayCircle className="mr-2 h-4 w-4" /> Mulai Proses Tindak Lanjut
                    </Button>
                  </div>
                )}

                {/* Step 3: progress & kendala */}
                {(d.status === "PROSES" || isOverdue) && (
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="text-sm font-semibold text-foreground">Progress Capaian (%)</label>
                        <span className="rounded-md bg-sky-100 px-2 py-1 text-sm font-bold text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">{progressVal}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={99}
                        value={progressVal}
                        onChange={(e) => setProgressVal(Number(e.target.value))}
                        className="w-full accent-sky-700"
                      />
                      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                        <span>0%</span><span>50%</span><span>99%</span>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-foreground">Kendala (jika ada)</label>
                      <Textarea
                        value={kendalaVal}
                        onChange={(e) => setKendalaVal(e.target.value)}
                        placeholder="Tuliskan kendala/hambatan di lapangan jika ada. Kosongkan bila tidak ada kendala."
                        className="min-h-[90px]"
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">Kendala akan terlihat oleh Pimpinan/Admin sebagai bahan pertimbangan intervensi.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button onClick={handleSaveProgress} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                        <Save className="mr-2 h-4 w-4" /> Simpan Progress & Kendala
                      </Button>
                      {saveMsg && <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{saveMsg}</span>}
                      {saveErr && <span className="text-sm font-medium text-red-600 dark:text-red-300">{saveErr}</span>}
                    </div>
                  </div>
                )}

                {/* Step 4: upload bukti */}
                {(d.status === "PROSES" || isOverdue) && (
                  <div className="rounded-xl border border-emerald-200 bg-card p-4 dark:border-emerald-900/70">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Upload className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">Unggah Bukti Pelaporan (Wajib untuk Selesai)</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Sistem <span className="font-semibold text-foreground">mengunci</span> perubahan status menjadi Selesai sebelum bukti pelaporan diunggah. Format: PDF/JPG/PNG/DOC/DOCX. Maksimal 15 MB.
                        </p>
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <Input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,.jpg,.jpeg,.png,.doc,.docx" className="max-w-sm" />
                          <Button
                            onClick={() => handleUpload(fileRef.current?.files?.[0] ?? null)}
                            disabled={uploading}
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <Upload className="mr-2 h-4 w-4" /> {uploading ? "Mengunggah..." : "Upload & Selesaikan"}
                          </Button>
                        </div>
                        {uploading && <div className="mt-3" role="status" aria-live="polite"><div className="mb-1 flex justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"><span>Memproses file…</span><span>{uploadProgress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950/50"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${uploadProgress}%` }} /></div></div>}
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          Setelah diunggah, status otomatis menjadi <span className="font-semibold text-emerald-700 dark:text-emerald-300">Selesai (Hijau)</span> jika tepat waktu, atau <span className="font-semibold text-orange-700 dark:text-orange-300">Selesai (Oranye)</span> jika melewati tenggat.
                        </p>
                        {uploadErr && <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">{uploadErr}</p>}
                        {uploadOk && <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">{uploadOk}</p>}
                      </div>
                    </div>
                  </div>
                )}

                {(d.status === "PROSES" || isOverdue) && !d.buktiPelaporan && (
                  <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p><span className="font-semibold">Catatan:</span> Tombol/status "Selesai" tidak tersedia sebelum bukti pelaporan diunggah. Ini adalah penguncian sistem sesuai SOP.</p>
                  </div>
                )}

                {isDone && (
                  <div className={`rounded-xl border p-4 ${d.status === "SELESAI_TEPAT" ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200" : "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200"}`}>
                    <p className="font-semibold flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Disposisi telah diselesaikan</p>
                    <p className="mt-1 text-sm">{d.status === "SELESAI_TEPAT" ? "Bukti pelaporan diunggah sebelum/tenggat waktu." : "Bukti pelaporan diunggah setelah melewati tenggat waktu."}</p>
                  </div>
                )}

                {isOverdue && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
                    <p className="font-semibold flex items-center gap-2"><XCircle className="h-4 w-4" /> Tenggat waktu telah lewat</p>
                    <p className="mt-1 text-sm">Anda masih dapat memperbarui progress dan mengunggah bukti. Setelah laporan diunggah, status akan tercatat sebagai selesai terlambat.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Assignment parameter panel */}
          {(canManage || canPimpinanComplete) && (
            <Card className="overflow-hidden border-amber-200/80 bg-card dark:border-amber-900/60">
              <CardHeader className="border-b border-amber-200/60 bg-amber-50/50 pb-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold">Parameter Tindak Lanjut</CardTitle>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {canManage
                        ? "Tetapkan PIC pelaksana, arahan teknis, dan tenggat waktu disposisi."
                        : "Lengkapi parameter yang masih kosong. PIC dan parameter yang sudah terisi tidak dapat diubah."}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-foreground">PIC Pelaksana</label>
                    {canManage ? (
                      <Select
                        value={assignPic}
                        onChange={setAssignPic}
                        placeholder="-- Pilih PIC --"
                        options={picUsers.map((u) => ({ value: u.id, label: `${u.displayName} – ${u.jabatan}` }))}
                        aria-label="PIC Pelaksana"
                      />
                    ) : (
                      <Input value={d.picNama || "(Belum ditetapkan)"} readOnly aria-label="PIC Pelaksana" />
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-foreground">Tenggat Waktu (Deadline)</label>
                    <DatePicker value={assignDeadline} onChange={setAssignDeadline} withTime disabled={!canManage && !!d.tenggatWaktu} aria-label="Tenggat waktu" />
                    {(!d.tenggatWaktu || canManage) && <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {[{label:'+1 hari',days:1},{label:'+3 hari',days:3},{label:'+7 hari',days:7}].map((p) => (
                        <button key={p.days} type="button" onClick={() => { const dt=new Date(Date.now()+p.days*24*60*60*1000); const pad=(n:number)=>String(n).padStart(2,'0'); setAssignDeadline(`${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`); }} className="rounded-lg border border-border/70 bg-background px-2 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-primary/40 hover:bg-accent">{p.label}</button>
                      ))}
                    </div>}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-foreground">Arahan Teknis</label>
                  <Textarea value={assignArahan} onChange={(e) => setAssignArahan(e.target.value)} placeholder="Tuliskan rincian arahan teknis untuk PIC..." className="min-h-[90px]" disabled={!canManage && !!d.arahanTeknis.trim()} />
                </div>
                {canManage && <div>
                  <label className="mb-1.5 block text-sm font-semibold text-foreground">Catatan Admin (opsional)</label>
                  <Input value={assignCatatan} onChange={(e) => setAssignCatatan(e.target.value)} placeholder="Catatan internal admin" />
                </div>}
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={handleAssign} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                    <Save className="mr-2 h-4 w-4" /> {canManage ? "Simpan Parameter Tindak Lanjut" : "Lengkapi Parameter"}
                  </Button>
                  {assignMsg && <span className={`text-sm font-medium ${assignError ? "text-red-600 dark:text-red-300" : "text-emerald-700 dark:text-emerald-300"}`}>{assignMsg}</span>}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: progress & evidence & timeline */}
        <div className="space-y-5">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Progress Tindak Lanjut</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <span className="text-4xl font-black text-foreground">{d.progress}%</span>
                <span className="text-xs text-muted-foreground">capaian</span>
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${
                    d.progress >= 100 ? "bg-emerald-500" : d.progress >= 50 ? "bg-sky-600" : "bg-amber-500"
                  }`}
                  style={{ width: `${d.progress}%` }}
                />
              </div>
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kendala</p>
                <div className={`rounded-lg border p-3 text-sm ${d.kendala ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200" : "border-border bg-muted/30 text-muted-foreground"}`}>
                  {d.kendala || "Tidak ada kendala dilaporkan."}
                </div>
              </div>
            </CardContent>
          </Card>

          {canManage && d.buktiPelaporan && (d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT") && (
            <Card className="border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/60 dark:bg-indigo-950/25">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">Verifikasi Laporan</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder="Catatan verifikasi atau permintaan revisi (opsional)" className="min-h-[80px] bg-background" />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={async () => { await verifyReport(d.id, true, reviewNote); toast({ title: "Laporan diverifikasi", description: "Bukti pelaporan dinyatakan sesuai.", variant: "success" }); }} className="bg-emerald-600 text-white hover:bg-emerald-700"><CheckCircle2 className="mr-2 h-4 w-4" /> Setujui Laporan</Button>
                  <Button variant="outline" onClick={async () => { await verifyReport(d.id, false, reviewNote); toast({ title: "Laporan dikembalikan", description: "PIC diminta melakukan revisi.", variant: "default" }); }} className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/40"><XCircle className="mr-2 h-4 w-4" /> Minta Revisi</Button>
                </div>
                {d.laporanDiverifikasiOleh && <p className="text-xs text-indigo-800 dark:text-indigo-300">Diverifikasi oleh {d.laporanDiverifikasiOleh} pada {formatDateTime(d.laporanDiverifikasiAt)}</p>}
              </CardContent>
            </Card>
          )}

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Surat Dasar Disposisi</CardTitle>
            </CardHeader>
            <CardContent>
              {d.suratDasar ? (
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900/60 dark:bg-sky-950/25">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-sky-950 dark:text-sky-100">{d.suratDasar.name}</p>
                      <p className="mt-0.5 text-xs text-sky-700 dark:text-sky-300">Diunggah: {formatDateTime(d.suratDasar.uploadedAt)}</p>
                      <p className="text-xs text-sky-700 dark:text-sky-300">{Math.round(d.suratDasar.size / 1024)} KB • PDF</p>
                    </div>
                  </div>
                  {d.suratDasar.dataUrl && (
                    <>
                      <button type="button" onClick={() => setPreviewSuratDasarOpen(true)} className="mt-3 inline-flex text-xs font-semibold text-sky-800 underline dark:text-sky-300">
                        Buka pratinjau / unduh surat dasar
                      </button>
                      <FileViewer url={d.suratDasar.dataUrl} open={previewSuratDasarOpen} onOpenChange={setPreviewSuratDasarOpen} title={d.suratDasar.name} />
                    </>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-5 text-center">
                  <FileText className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium text-foreground">Belum ada surat dasar</p>
                  <p className="mt-1 text-xs text-muted-foreground">Surat sumber disposisi belum dilampirkan.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Bukti Pelaporan</CardTitle>
            </CardHeader>
            <CardContent>
              {d.buktiPelaporan ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <Paperclip className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-emerald-900 dark:text-emerald-200">{d.buktiPelaporan.name}</p>
                      <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">Diunggah: {formatDateTime(d.buktiPelaporan.uploadedAt)}</p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300">{Math.round(d.buktiPelaporan.size / 1024)} KB</p>
                    </div>
                  </div>
                  {d.buktiPelaporan.dataUrl && d.buktiPelaporan.type.startsWith("image/") && (
                    <button type="button" onClick={() => setPreviewOpen(true)} className="mt-3 block w-full cursor-zoom-in rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" aria-label="Buka pratinjau gambar bukti">
                      <img src={d.buktiPelaporan.dataUrl} alt="Bukti pelaporan" loading="lazy" decoding="async" className="max-h-56 w-full rounded-lg border border-emerald-200 object-contain bg-white" />
                    </button>
                  )}
                  {d.buktiPelaporan.dataUrl && (
                    <button type="button" onClick={() => setPreviewOpen(true)} className="mt-3 inline-flex text-xs font-semibold text-emerald-800 underline dark:text-emerald-300">
                      Buka pratinjau / unduh bukti
                    </button>
                  )}
                  {d.buktiPelaporan.dataUrl && <FileViewer url={d.buktiPelaporan.dataUrl} open={previewOpen} onOpenChange={setPreviewOpen} title={d.buktiPelaporan.name} />}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-5 text-center">
                  <Paperclip className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium text-foreground">Belum ada bukti pelaporan</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isPicOwner ? "Unggah bukti pada panel tindak lanjut setelah pekerjaan selesai." : "PIC belum mengunggah bukti pelaporan."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Riwayat Aktivitas</CardTitle>
            </CardHeader>
            <CardContent>
              {relatedActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
              ) : (
                <div className="space-y-4">
                  {relatedActivities.map((a, idx) => {
                    const actor = users.find((user) => user.id === a.userId);
                    const actorName = a.userName?.trim() || actor?.displayName || actor?.nama || actor?.username || "Akun tidak tersedia";
                    return (
                      <div key={a.id} className="flex gap-3">
                        <div className="relative flex flex-col items-center">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[10px] font-bold text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                            {actorName.charAt(0)}
                          </div>
                          {idx < relatedActivities.length - 1 && <div className="mt-1 h-full w-px bg-border" />}
                        </div>
                        <div className="min-w-0 pb-1">
                          <p className="text-xs font-semibold text-foreground">{actorName.split(",")[0]}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{a.description}</p>
                          <p className="mt-1 text-[10px] text-muted-foreground">{formatRelative(a.timestamp)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

