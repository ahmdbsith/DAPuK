import { ShieldCheck, Database, Bell, Cloud, FileText, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionCard } from "@/components/shared/SectionCard";
import { Card, CardContent } from "@/components/ui/card";
import { isFirebaseConfigured } from "@/lib/firebase/config";

const modules = [
  { icon: FileText, title: "Disposisi & Tindak Lanjut", desc: "Pencatatan disposisi, penugasan PIC, progress, kendala, bukti pelaporan, dan status otomatis." },
  { icon: Users, title: "Role & Akses", desc: "Pimpinan, Admin, dan PIC dengan hak akses berbeda. PIC hanya melihat tugasnya." },
  { icon: Bell, title: "Notifikasi", desc: "Notifikasi in-app Firestore dan Web Push ke perangkat (jika diaktifkan)." },
  { icon: Database, title: "Data Real Firebase", desc: "Firestore/Auth sebagai sumber data utama. Tanpa mode demo." },
  { icon: Cloud, title: "Lampiran", desc: "Foto bukti via Cloudinary, dokumen via Firebase Storage." },
  { icon: ShieldCheck, title: "Audit & Keamanan", desc: "Log aktivitas, validasi input, rules Firestore, dan kontrol akses." },
];

export function TentangSistemPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Sistem" title="Tentang DAPuK" description="Informasi singkat tentang aplikasi DAPuK Sampung." />
      <Card className="border-border/60 bg-gradient-to-r from-[#0f2a4a] to-[#1e4d7b] text-white">
        <CardContent className="p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">DAPuK</p>
          <h2 className="mt-2 text-2xl font-extrabold">Dashboard Pantau Kinerja</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-200">Aplikasi monitoring tindak lanjut disposisi Kecamatan Sampung, Kabupaten Ponorogo. Digunakan untuk mencatat disposisi, memantau progres PIC, dan mengevaluasi ketepatan waktu tindak lanjut.</p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">Kecamatan Sampung</span>
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">Kabupaten Ponorogo</span>
            <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-emerald-100 ring-1 ring-emerald-400/20">{isFirebaseConfigured ? "Firebase aktif" : "Firebase belum dikonfigurasi"}</span>
          </div>
        </CardContent>
      </Card>

      <SectionCard title="Modul Utama" description="Komponen utama sistem DAPuK.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="rounded-xl border border-border/60 bg-background p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{m.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{m.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Prinsip Kerja" description="Prinsip operasional yang dipakai aplikasi.">
        <div className="grid gap-3 md:grid-cols-2">
          {[
            "Data real Firebase sebagai sumber utama (bukan demo).",
            "PIC hanya melihat disposisi miliknya sendiri.",
            "Status selesai dihitung otomatis dari waktu tenggat vs waktu selesai.",
            "Notifikasi in-app tersimpan; push dikirim best-effort ke device.",
            "Bukti pelaporan wajib saat menyelesaikan disposisi (sesuai alur).",
            "Aktivitas penting dicatat untuk audit trail.",
          ].map((t, i) => (
            <div key={t} className="flex gap-3 rounded-xl border border-border/60 p-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold">{i + 1}</span>
              <span className="text-muted-foreground">{t}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
