import { useNavigate } from "react-router-dom";
import { FileBarChart2, CalendarRange, AlertTriangle, Users, Download, Grid3X3, Clock, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionCard } from "@/components/shared/SectionCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const reports = [
  { to: "/laporan", title: "Laporan Kinerja", desc: "Rekap kinerja tindak lanjut disposisi (5 metrik utama).", icon: FileBarChart2, color: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" },
  { to: "/laporan-bulanan", title: "Laporan Bulanan", desc: "Rekap disposisi per bulan dengan export CSV.", icon: CalendarRange, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" },
  { to: "/laporan-keterlambatan", title: "Laporan Keterlambatan", desc: "Daftar disposisi terlambat/melewati tenggat.", icon: AlertTriangle, color: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" },
  { to: "/rekap-pic", title: "Rekap per PIC", desc: "Perbandingan kinerja tiap PIC.", icon: Users, color: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
  { to: "/detail-pic", title: "Detail PIC", desc: "Detail profil dan riwayat disposisi per PIC.", icon: Users, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300" },
  { to: "/matriks-bulanan", title: "Matriks Bulanan", desc: "Matriks jumlah disposisi per PIC per bulan.", icon: Grid3X3, color: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300" },
  { to: "/monitoring-sla", title: "Monitoring SLA", desc: "Pantau tenggat aktif dan risiko keterlambatan.", icon: Clock, color: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300" },
  { to: "/pusat-export", title: "Pusat Export", desc: "Export CSV disposisi, pengguna, aktivitas.", icon: Download, color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
];

export function PusatLaporanPage() {
  const navigate = useNavigate();
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Laporan" title="Pusat Laporan" description="Akses cepat semua laporan, rekap, dan export DAPuK." />
      <SectionCard title="Pilih Laporan" description="Klik laporan yang ingin dibuka.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((r) => {
            const Icon = r.icon;
            return (
              <Card key={r.to} className="border-border/60 transition-shadow hover:shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r.color}`}><Icon className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">{r.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
                      <Button variant="ghost" size="sm" className="mt-2 -ml-2 gap-1 text-primary" onClick={() => navigate(r.to)}>Buka <ArrowRight className="h-3.5 w-3.5" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
