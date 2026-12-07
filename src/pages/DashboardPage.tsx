import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList, CheckCircle2, AlertTriangle, Clock, XCircle,
  ArrowRight, TrendingUp, Users, FileText, Activity,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { ROLE_LABELS, STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES } from "@/constants";
import type { DisposisiStatus } from "@/types";
import { formatDate, formatCountdown, formatRelative } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const PIE_COLORS: Record<string, string> = {
  "Tepat Waktu": "#10b981",
  "Terlambat (Selesai)": "#f97316",
  "Belum Selesai": "#ef4444",
  "Proses": "#f59e0b",
  "Dibaca": "#3b82f6",
  "Belum Dibaca": "#f87171",
};

export function DashboardPage() {
  const { profile } = useAuth();
  const { visibleDisposisi, statsForCurrentUser, overallStats, disposisi, activities, users } = useDapuk();
  const navigate = useNavigate();
  const role = profile?.role ?? "PIC";
  const isPic = role === "PIC";
  const stats = statsForCurrentUser;
  const showOverall = !isPic;

  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const refreshGreeting = () => setCurrentTime(new Date());
    const timer = window.setInterval(refreshGreeting, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const greetingName = profile?.displayName?.split(",")[0] ?? "Pengguna";
  const currentHour = currentTime.getHours();
  const greeting = currentHour < 3 ? "Selamat malam" : currentHour < 11 ? "Selamat pagi" : currentHour < 15 ? "Selamat siang" : currentHour < 18 ? "Selamat sore" : "Selamat malam";

  // chart data
  const statusDist = useMemo(() => {
    const list = showOverall ? disposisi : visibleDisposisi;
    const counts: Record<DisposisiStatus, number> = {
      BELUM_DIBACA: 0, DIBACA: 0, PROSES: 0, SELESAI_TEPAT: 0, SELESAI_TERLAMBAT: 0, BELUM_SELESAI: 0,
    };
    list.forEach((d) => { counts[d.status]++; });
    return [
      { name: "Belum Dibaca", value: counts.BELUM_DIBACA, fill: "#ef4444" },
      { name: "Dibaca", value: counts.DIBACA, fill: "#3b82f6" },
      { name: "Proses", value: counts.PROSES, fill: "#f59e0b" },
      { name: "Selesai Tepat Waktu", value: counts.SELESAI_TEPAT, fill: "#10b981" },
      { name: "Selesai Terlambat", value: counts.SELESAI_TERLAMBAT, fill: "#f97316" },
      { name: "Belum Selesai", value: counts.BELUM_SELESAI, fill: "#b91c1c" },
    ];
  }, [disposisi, visibleDisposisi, showOverall]);

  const barData = useMemo(() => {
    const list = showOverall ? disposisi : visibleDisposisi;
    const counts: Record<DisposisiStatus, number> = {
      BELUM_DIBACA: 0, DIBACA: 0, PROSES: 0, SELESAI_TEPAT: 0, SELESAI_TERLAMBAT: 0, BELUM_SELESAI: 0,
    };
    list.forEach((d) => { counts[d.status]++; });
    return [
      { label: "Belum\nDibaca", jumlah: counts.BELUM_DIBACA },
      { label: "Dibaca", jumlah: counts.DIBACA },
      { label: "Proses\nTL", jumlah: counts.PROSES },
      { label: "Selesai\nTepat", jumlah: counts.SELESAI_TEPAT },
      { label: "Selesai\nTerlambat", jumlah: counts.SELESAI_TERLAMBAT },
      { label: "Belum\nSelesai", jumlah: counts.BELUM_SELESAI },
    ];
  }, [disposisi, visibleDisposisi, showOverall]);

  const pieData = useMemo(() => statusDist.filter((d) => d.value > 0), [statusDist]);

  const recent = useMemo(() => {
    const list = [...visibleDisposisi].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return list.slice(0, 6);
  }, [visibleDisposisi]);

  const urgent = useMemo(() => {
    return visibleDisposisi
      .filter((d) => ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status))
      .sort((a, b) => new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime())
      .slice(0, 5);
  }, [visibleDisposisi]);

  const recentActivities = useMemo(() => {
    const list = isPic ? activities.filter((a) => a.userId === profile?.id || visibleDisposisi.some((d) => d.id === a.disposisiId)) : activities;
    return list.slice(0, 6);
  }, [activities, isPic, profile?.id, visibleDisposisi]);

  const perPic = useMemo(() => {
    if (isPic) return [];
    return users.filter((u) => u.role === "PIC").map((u) => {
      const list = disposisi.filter((d) => d.picId === u.id);
      const total = list.length;
      const selesai = list.filter((d) => d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT").length;
      const aktif = list.filter((d) => ["BELUM_DIBACA","DIBACA","PROSES","BELUM_SELESAI"].includes(d.status)).length;
      const tepat = list.filter((d) => d.status === "SELESAI_TEPAT").length;
      const terlambat = list.filter((d) => d.status === "SELESAI_TERLAMBAT" || d.status === "BELUM_SELESAI").length;
      return { u, total, selesai, aktif, tepat, terlambat, pct: total ? Math.round((selesai/total)*100) : 0 };
    });
  }, [isPic, users, disposisi]);

  const completionRate = stats.total === 0 ? 0 : Math.round((stats.tertindakLanjuti / stats.total) * 100);
  const onTimeRate = stats.tertindakLanjuti === 0 ? 0 : Math.round((stats.tepatWaktu / stats.tertindakLanjuti) * 100);

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f2a4a] via-[#163a63] to-[#1e4d7b] p-5 text-white shadow-lg sm:p-6">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-400/10 blur-2xl" />
        <div className="absolute bottom-0 right-20 h-24 w-24 rounded-full bg-white/5 blur-xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Dashboard Pantau Kinerja</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{greeting}, {greetingName}</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-200">
              {isPic
                ? "Berikut ringkasan kinerja tindak lanjut disposisi Anda secara pribadi."
                : "Berikut ringkasan kinerja tindak lanjut disposisi seluruh unit kerja Kecamatan Sampung."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15">
                <Users className="h-3.5 w-3.5" /> {ROLE_LABELS[role]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-100 ring-1 ring-emerald-400/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Sistem aktif
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats cards - 5 metrik wajib */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Jumlah Disposisi"
          value={stats.total}
          subtitle="Total tugas"
          icon={ClipboardList}
          tone="slate"
        />
        <StatCard
          label="Tertindak Lanjuti"
          value={stats.tertindakLanjuti}
          subtitle="Selesai (Hijau + Oranye)"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Tidak Tertindak Lanjuti"
          value={stats.tidakTertindakLanjuti}
          subtitle="Belum dibaca / dibaca / proses / belum selesai"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="TL Tepat Waktu"
          value={stats.tepatWaktu}
          subtitle="Selesai (Hijau)"
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          label="TL Melebihi Waktu"
          value={stats.melebihiWaktu}
          subtitle="Selesai oranye + Belum selesai merah"
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      {/* Progress ringkasan */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Tingkat Penyelesaian</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Tertindak lanjuti</span>
                <span className="font-bold text-foreground">{completionRate}%</span>
              </div>
              <Progress value={completionRate} className="h-2.5" />
              <p className="mt-1 text-[11px] text-muted-foreground">{stats.tertindakLanjuti} dari {stats.total} disposisi selesai</p>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Ketepatan waktu (dari yang selesai)</span>
                <span className="font-bold text-foreground">{onTimeRate}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-orange-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${onTimeRate}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{stats.tepatWaktu} tepat waktu dari {stats.tertindakLanjuti} selesai</p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/20">
                <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">{stats.tepatWaktu}</p>
                <p className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-400/80">Tepat waktu</p>
              </div>
              <div className="rounded-xl bg-orange-50 p-3 dark:bg-orange-950/20">
                <p className="text-2xl font-extrabold text-orange-700 dark:text-orange-400">{stats.melebihiWaktu}</p>
                <p className="text-[11px] font-medium text-orange-700/80 dark:text-orange-400/80">Melebihi waktu</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Distribusi Status Disposisi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    cursor={{ fill: "rgba(15,42,74,0.04)" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 }}
                  />
                  <Bar dataKey="jumlah" name="Jumlah" radius={[6, 6, 0, 0]} fill="#1e4d7b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Pie chart */}
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Komposisi Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              {pieData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Belum ada data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Perlu perhatian */}
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-sm font-semibold text-foreground">Perlu Perhatian</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">Disposisi aktif dengan tenggat terdekat</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate("/disposisi")}>
              Lihat semua <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {urgent.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Tidak ada disposisi yang perlu perhatian saat ini.
                </div>
              ) : (
                urgent.map((d) => {
                  const cd = formatCountdown(d.tenggatWaktu);
                  return (
                    <button
                      key={d.id}
                      onClick={() => navigate(`/disposisi/${d.id}`)}
                      className="flex w-full items-start gap-3 rounded-xl border border-border/60 bg-background p-3 text-left transition hover:border-sky-200 hover:bg-sky-50/40 dark:hover:bg-sky-950/10"
                    >
                      <div className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">{d.perihal}</p>
                          <StatusBadge status={d.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {d.picNama} • Tenggat: {formatDate(d.tenggatWaktu, "dd MMM yyyy, HH:mm")}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-sky-600" style={{ width: `${d.progress}%` }} />
                          </div>
                          <span className="text-[11px] font-medium text-muted-foreground">{d.progress}%</span>
                        </div>
                      </div>
                      <div className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${cd.isOverdue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                        {cd.text}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity & recent disposisi */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Disposisi Terbaru</CardTitle>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate("/disposisi")}>Lihat semua</Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recent.map((d) => (
                <button key={d.id} onClick={() => navigate(`/disposisi/${d.id}`)} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-muted/40">
                  <div className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{d.perihal}</p>
                    <p className="text-[11px] text-muted-foreground">{d.picNama} • {formatRelative(d.updatedAt)}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Aktivitas Terkini</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>
              ) : (
                recentActivities.map((a) => (
                  <div key={a.id} className="flex gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-foreground"><span className="font-semibold">{a.userName.split(",")[0]}</span> <span className="text-muted-foreground">{a.description}</span></p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatRelative(a.timestamp)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {showOverall && perPic.length > 0 && (
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">Rekap Cepat per PIC</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/60 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3 text-center">Total</th>
                  <th className="px-4 py-3 text-center">Aktif</th>
                  <th className="px-4 py-3 text-center">Selesai</th>
                  <th className="px-4 py-3 text-center">Tepat Waktu</th>
                  <th className="px-4 py-3 text-center">Melebihi Waktu</th>
                  <th className="px-4 py-3 text-center">% Selesai</th>
                </tr>
              </thead>
              <tbody>
                {perPic.map((r) => (
                  <tr key={r.u.id} className="border-b border-border/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{r.u.displayName}</p>
                      <p className="text-xs text-muted-foreground">{r.u.jabatan}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{r.total}</td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-700 dark:text-amber-300">{r.aktif}</td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.selesai}</td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">{r.tepat}</td>
                    <td className="px-4 py-3 text-center font-semibold text-red-700 dark:text-red-300">{r.terlambat}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${r.pct >= 80 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200" : r.pct >= 50 ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200" : "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200"}`}>{r.pct}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {showOverall && (
        <p className="text-center text-[11px] text-muted-foreground">
          * Dashboard menampilkan statistik keseluruhan seluruh PIC Kecamatan Sampung.
        </p>
      )}
      {isPic && (
        <p className="text-center text-[11px] text-muted-foreground">
          * Dashboard menampilkan statistik individu milik Anda ({profile?.displayName}).
        </p>
      )}
    </div>
  );
}

function StatCard({
  label, value, subtitle, icon: Icon, tone,
}: {
  label: string; value: number; subtitle: string; icon: any; tone: "slate" | "green" | "amber" | "emerald" | "red";
}) {
  const tones: Record<string, { card: string; icon: string; value: string }> = {
    slate: { card: "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900", icon: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", value: "text-slate-900 dark:text-slate-100" },
    green: { card: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/70 dark:bg-emerald-950/30", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300", value: "text-emerald-700 dark:text-emerald-300" },
    amber: { card: "border-amber-200 bg-amber-50/50 dark:border-amber-900/70 dark:bg-amber-950/30", icon: "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300", value: "text-amber-700 dark:text-amber-300" },
    emerald: { card: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/70 dark:bg-emerald-950/30", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300", value: "text-emerald-700 dark:text-emerald-300" },
    red: { card: "border-red-200 bg-red-50/50 dark:border-red-900/70 dark:bg-red-950/30", icon: "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300", value: "text-red-700 dark:text-red-300" },
  };
  const t = tones[tone];
  return (
    <Card className={`border ${t.card} shadow-sm`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className={`mt-2 text-3xl font-black tracking-tight ${t.value}`}>{value}</p>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{subtitle}</p>
          </div>
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.icon}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: DisposisiStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
