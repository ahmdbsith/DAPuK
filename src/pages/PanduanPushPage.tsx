import { BellRing, Smartphone, Monitor, ShieldCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionCard } from "@/components/shared/SectionCard";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  { title: "Pastikan env VAPID terpasang", desc: "Isi VITE_VAPID_PUBLIC_KEY (client) dan VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (server) di Vercel. Public key harus pasangan private key yang sama." },
  { title: "Pastikan Firebase Admin aktif", desc: "Isi FIREBASE_SERVICE_ACCOUNT di environment server (JSON 1 baris atau base64 JSON). Ini dipakai untuk verifikasi token dan kirim data push subscription." },
  { title: "Deploy API notifications", desc: "Endpoint /api/notifications harus aktif. Cek dengan tool: npm run tool:notif-flow dan npm run tool:push." },
  { title: "Aktifkan notifikasi di perangkat", desc: "Login ke DAPuK, buka Pengaturan/Diagnostik Notifikasi, klik Aktifkan Notifikasi lalu izinkan permission browser." },
  { title: "Uji kirim notifikasi", desc: "Klik tombol Tes Push. Jika sukses, notifikasi akan muncul di perangkat (desktop/mobile) saat browser mengizinkan." },
  { title: "Pastikan pemicu event berjalan", desc: "Notifikasi push dipicu saat createNotification() dipanggil (mis. disposisi baru, disposisi diproses/selesai, intervensi pimpinan)." },
];

const checks = [
  "Gunakan HTTPS (Vercel otomatis HTTPS).",
  "Service worker /sw.js harus bisa diakses.",
  "Browser harus mendukung Notification + Service Worker + PushManager.",
  "Izin notifikasi tidak boleh dalam status 'denied'.",
  "Subscription tersimpan di Firestore koleksi pushSubscriptions.",
  "Token login Firebase user valid saat subscribe/test.",
];

const issues = [
  { problem: "Permission denied", solution: "Buka pengaturan situs browser, izinkan notifikasi untuk domain DAPuK, lalu muat ulang." },
  { problem: "Push terkirim tapi tidak muncul", solution: "Pastikan OS tidak menonaktifkan notifikasi browser, cek mode fokus/do-not-disturb, dan pastikan SW aktif." },
  { problem: "Subscription kosong", solution: "User belum klik Aktifkan Notifikasi atau VAPID public key tidak cocok." },
  { problem: "401/unauthorized", solution: "Token Firebase user tidak terkirim/expired. Login ulang lalu coba lagi." },
  { problem: "500 server", solution: "Cek FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE_KEY, dan log function Vercel." },
];

export function PanduanPushPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Panduan" title="Panduan Push Notifikasi (FCM/Web Push)" description="Langkah setup dan troubleshooting notifikasi push DAPuK di desktop dan mobile." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-sky-200 bg-sky-50/50 dark:border-sky-900/50 dark:bg-sky-950/20"><CardContent className="p-4 flex items-start gap-3"><div className="rounded-xl bg-sky-100 p-2 text-sky-700"><Monitor className="h-5 w-5" /></div><div><p className="text-sm font-semibold">Desktop</p><p className="text-xs text-muted-foreground">Chrome/Edge/Firefox modern dengan izin notifikasi.</p></div></CardContent></Card>
        <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20"><CardContent className="p-4 flex items-start gap-3"><div className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><Smartphone className="h-5 w-5" /></div><div><p className="text-sm font-semibold">Mobile</p><p className="text-xs text-muted-foreground">Android browser yang mendukung Web Push; iOS memerlukan dukungan PWA sesuai versi.</p></div></CardContent></Card>
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20"><CardContent className="p-4 flex items-start gap-3"><div className="rounded-xl bg-amber-100 p-2 text-amber-700"><ShieldCheck className="h-5 w-5" /></div><div><p className="text-sm font-semibold">Aman</p><p className="text-xs text-muted-foreground">VAPID private key dan service account hanya di server.</p></div></CardContent></Card>
      </div>

      <SectionCard title="Langkah Aktivasi" description="Ikuti urutan ini agar push notifikasi berfungsi.">
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={s.title} className="flex gap-4 rounded-xl border border-border/60 bg-background p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-sm font-bold text-white">{i + 1}</div>
              <div>
                <p className="text-sm font-semibold text-foreground">{s.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Checklist Teknis" description="Poin yang harus benar sebelum uji perangkat.">
          <div className="space-y-2">
            {checks.map((c) => (
              <div key={c} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span className="text-muted-foreground">{c}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Troubleshooting Cepat" description="Masalah umum dan solusi.">
          <div className="space-y-3">
            {issues.map((it) => (
              <div key={it.problem} className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/10">
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><AlertTriangle className="h-4 w-4 text-amber-600" /> {it.problem}</p>
                <p className="mt-1 text-sm text-muted-foreground">{it.solution}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground flex items-center gap-2"><BellRing className="h-4 w-4 text-primary" /> Perintah cek cepat</p>
          <pre className="mt-2 overflow-auto rounded-lg bg-muted/40 p-3 text-xs">npm run tool:env
npm run tool:push
npm run tool:notif-flow
npm run tool:security</pre>
        </CardContent>
      </Card>
    </div>
  );
}
