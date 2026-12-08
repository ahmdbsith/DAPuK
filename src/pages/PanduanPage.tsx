import { BookOpen, CheckCircle2, Clock3, FileUp, ShieldCheck, UserCog, UserRound, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SOP_NUMBER, SOP_EFFECTIVE_DATE } from "@/constants";

export function PanduanPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Panduan</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Panduan Penggunaan DAPuK</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ringkasan SOP, alur kerja, status, dan cara penggunaan aplikasi DAPuK.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/60"><CardContent className="p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Nomor SOP</p><p className="mt-1 text-sm font-bold text-foreground">{SOP_NUMBER}</p></CardContent></Card>
        <Card className="border-border/60"><CardContent className="p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Tanggal Efektif</p><p className="mt-1 text-sm font-bold text-foreground">{SOP_EFFECTIVE_DATE}</p></CardContent></Card>
        <Card className="border-border/60"><CardContent className="p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Nama SOP</p><p className="mt-1 text-sm font-bold text-foreground">Pengelolaan & Monitoring Disposisi melalui Aplikasi DAPuK</p></CardContent></Card>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" /> Hak Akses Pengguna</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300"><ShieldCheck className="h-4 w-4" /><p className="text-sm font-bold">Pimpinan</p></div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
              <li>• Memberi disposisi tugas prioritas.</li>
              <li>• Memantau progress, kendala, dan pelaporan seluruh PIC.</li>
              <li>• Melihat statistik kinerja keseluruhan.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900/60 dark:bg-sky-950/25">
            <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300"><UserCog className="h-4 w-4" /><p className="text-sm font-bold">Admin (Sekcam/Tim)</p></div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-sky-900 dark:text-sky-100">
              <li>• Memverifikasi disposisi Pimpinan.</li>
              <li>• Menetapkan PIC, arahan teknis, dan tenggat waktu.</li>
              <li>• Memantau dan memverifikasi pelaporan seluruh PIC.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300"><UserRound className="h-4 w-4" /><p className="text-sm font-bold">PIC (Pelaksana)</p></div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-emerald-900 dark:text-emerald-100">
              <li>• Mengelola tugas pada akun sendiri.</li>
              <li>• Memperbarui status, progress, dan kendala.</li>
              <li>• Mengunggah bukti pelaporan.</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><BookOpen className="h-4 w-4 text-primary" /> Alur SOP DAPuK</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[
            { no: "1", title: "Pemberian Disposisi (Pimpinan ke Admin)", desc: "Pimpinan login ke aplikasi DAPuK dan menginput disposisi tugas prioritas kepada PIC melalui sistem untuk diteruskan ke akun Admin.", icon: ShieldCheck, tone: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" },
            { no: "2", title: "Penetapan Parameter Tindak Lanjut (Admin ke PIC)", desc: "Admin (Sekretaris Kecamatan dan Tim) memverifikasi disposisi Pimpinan, kemudian menetapkan PIC pelaksana, rincian arahan, serta tenggat waktu (deadline).", icon: UserCog, tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
            { no: "3", title: "Status Awal: Belum Dibaca (Merah)", desc: "Setelah parameter ditetapkan, status awal pada akun PIC tercatat sebagai Belum Dibaca.", icon: Clock3, tone: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" },
            { no: "4", title: "PIC Membuka Disposisi → Dibaca (Biru)", desc: "Ketika PIC membuka/mengeklik disposisi masuk di dalam aplikasi, status otomatis berubah dari Belum Dibaca (Merah) menjadi Dibaca (Biru).", icon: CheckCircle2, tone: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" },
            { no: "5", title: "PIC Mulai Mengerjakan → Proses Tindak Lanjut (Kuning)", desc: "Saat mulai mengerjakan tugas, PIC mengubah status dari Dibaca (Biru) menjadi Proses Tindak Lanjut (Kuning).", icon: Clock3, tone: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
            { no: "6", title: "Pembaruan Progress & Kendala", desc: "Selama tenggat waktu berjalan, PIC wajib memperbarui Progress (%) sesuai capaian riil dan mengisi Kendala bila ada hambatan lapangan.", icon: CheckCircle2, tone: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
            { no: "7", title: "Unggah Bukti Pelaporan", desc: "Setelah pekerjaan selesai, PIC wajib mengunggah bukti pelaporan. Sistem mengunci perubahan status menjadi Selesai apabila bukti pelaporan belum diunggah.", icon: FileUp, tone: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" },
            { no: "8", title: "Status Akhir Otomatis", desc: "Selesai Hijau: diunggah sebelum/tepat tenggat. Selesai Oranye: diunggah setelah tenggat. Belum Selesai Merah: melewati batas waktu tanpa penyelesaian (otomatis oleh sistem).", icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.no} className="flex gap-3 rounded-xl border border-border/60 bg-background p-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${s.tone}`}><Icon className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground"><span className="mr-1 text-muted-foreground">{s.no}.</span>{s.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3"><CardTitle className="text-base">Indikator Status</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ["Belum Dibaca", "Merah", "Disposisi sudah ditetapkan, belum dibuka PIC."],
              ["Dibaca", "Biru", "PIC sudah membuka disposisi."],
              ["Proses Tindak Lanjut", "Kuning", "PIC sedang mengerjakan tugas."],
              ["Selesai (Tepat Waktu)", "Hijau", "Bukti diunggah sebelum/tepat tenggat."],
              ["Selesai (Terlambat)", "Oranye", "Bukti diunggah setelah tenggat."],
              ["Belum Selesai", "Merah", "Melewati tenggat tanpa penyelesaian (otomatis)."],
            ].map(([name, color, desc]) => (
              <div key={name} className="flex items-start justify-between gap-3 rounded-lg border border-border/50 px-3 py-2">
                <div><p className="font-medium text-foreground">{name}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{color}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/20">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base text-amber-900 dark:text-amber-200"><AlertTriangle className="h-4 w-4" /> Aturan Penting</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-amber-900 dark:text-amber-100">
            <p>• PIC wajib mengunggah bukti pelaporan sebelum status dapat menjadi <b>Selesai</b>.</p>
            <p>• Progress (%) diperbarui manual oleh PIC sesuai capaian riil.</p>
            <p>• Kendala diisi bila ada hambatan lapangan untuk bahan pertimbangan intervensi Pimpinan/Admin.</p>
            <p>• Jika tenggat terlewati dan pekerjaan belum selesai, sistem otomatis mengubah status menjadi <b>Belum Selesai</b>.</p>
            <p>• Seluruh riwayat disposisi, progress, kendala, dan bukti laporan terekam otomatis dalam database DAPuK.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
