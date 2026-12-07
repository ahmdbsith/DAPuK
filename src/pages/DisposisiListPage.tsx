import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Filter, Eye, Clock, AlertTriangle, FileText, ChevronRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES, SIFAT_BADGE_CLASSES } from "@/constants";
import type { DisposisiStatus } from "@/types";
import { formatDate, formatCountdown } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

const STATUS_OPTIONS: { value: "ALL" | DisposisiStatus; label: string }[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "BELUM_DIBACA", label: "Belum Dibaca" },
  { value: "DIBACA", label: "Dibaca" },
  { value: "PROSES", label: "Proses Tindak Lanjut" },
  { value: "SELESAI_TEPAT", label: "Selesai (Tepat Waktu)" },
  { value: "SELESAI_TERLAMBAT", label: "Selesai (Melebihi Waktu)" },
  { value: "BELUM_SELESAI", label: "Belum Selesai" },
];

export function DisposisiListPage() {
  const { profile } = useAuth();
  const { visibleDisposisi, users } = useDapuk();
  const navigate = useNavigate();
  const role = profile?.role ?? "PIC";

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DisposisiStatus>("ALL");
  const [picFilter, setPicFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"terbaru" | "tenggat">("terbaru");
  const picUsers = users.filter((u) => u.role === "PIC");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return visibleDisposisi.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (role !== "PIC" && picFilter !== "ALL" && d.picId !== picFilter) return false;
      if (!term) return true;
      const hay = `${d.nomorAgenda} ${d.nomorSurat} ${d.perihal} ${d.asalSurat} ${d.picNama} ${d.isiDisposisi}`.toLowerCase();
      return hay.includes(term);
    }).sort((a, b) => {
      if (sortBy === "tenggat") return new Date(a.tenggatWaktu).getTime() - new Date(b.tenggatWaktu).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [visibleDisposisi, q, statusFilter, picFilter, role, sortBy]);

  const counts = useMemo(() => {
    const c = { ALL: visibleDisposisi.length, BELUM_DIBACA: 0, DIBACA: 0, PROSES: 0, SELESAI_TEPAT: 0, SELESAI_TERLAMBAT: 0, BELUM_SELESAI: 0 } as Record<string, number>;
    visibleDisposisi.forEach((d) => { c[d.status] = (c[d.status] || 0) + 1; });
    return c;
  }, [visibleDisposisi]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Daftar Disposisi</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "PIC"
              ? "Daftar tugas disposisi yang ditugaskan kepada Anda."
              : "Pantau seluruh disposisi dan tindak lanjut PIC di Kecamatan Sampung."}
          </p>
        </div>
        {(role === "PIMPINAN" || role === "ADMIN") && (
          <Button onClick={() => navigate("/disposisi/baru")} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">
            <Plus className="mr-2 h-4 w-4" /> Buat Disposisi
          </Button>
        )}
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => {
          const active = statusFilter === opt.value;
          const count = counts[opt.value] ?? 0;
          return (
            <button
              key={opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-[#0f2a4a] bg-[#0f2a4a] text-white"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {opt.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <Card className="border-border/60">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="text-sm font-semibold">
              {filtered.length} disposisi {statusFilter !== "ALL" ? `• ${STATUS_LABELS[statusFilter]}` : ""}
            </CardTitle>
            <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
              {role !== "PIC" && (
                <div className="md:w-56">
                  <Select
                    value={picFilter}
                    onChange={setPicFilter}
                    aria-label="Filter PIC"
                    options={[
                      { value: "ALL", label: "Semua PIC" },
                      ...picUsers.map((u) => ({ value: u.id, label: u.displayName.split(",")[0] })),
                    ]}
                  />
                </div>
              )}
              <div className="md:w-48">
                <Select
                  value={sortBy}
                  onChange={(value) => setSortBy(value as "terbaru" | "tenggat")}
                  aria-label="Urutkan disposisi"
                  options={[
                    { value: "terbaru", label: "Urut: Terbaru" },
                    { value: "tenggat", label: "Urut: Tenggat Terdekat" },
                  ]}
                />
              </div>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari nomor, perihal, PIC, asal surat..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/60 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">No. Agenda / Surat</th>
                  <th className="px-4 py-3">Perihal & PIC</th>
                  <th className="px-4 py-3">Tenggat Waktu</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center">
                      <div className="mx-auto max-w-sm">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <p className="font-semibold text-foreground">Tidak ada disposisi</p>
                        <p className="mt-1 text-sm text-muted-foreground">Tidak ditemukan data yang cocok dengan filter saat ini.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => {
                    const cd = formatCountdown(d.tenggatWaktu);
                    const overdue = cd.isOverdue && !["SELESAI_TEPAT", "SELESAI_TERLAMBAT", "BELUM_SELESAI"].includes(d.status);
                    return (
                      <tr key={d.id} className="border-b border-border/40 align-top transition hover:bg-muted/40">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-foreground">{d.nomorAgenda}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{d.nomorSurat}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">{formatDate(d.tanggalDisposisi, "dd MMM yyyy")}</p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground">{d.perihal}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">Asal: {d.asalSurat}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SIFAT_BADGE_CLASSES[d.sifat] || "bg-muted text-muted-foreground"}`}>{d.sifat}</span>
                                <span className="text-[11px] text-muted-foreground">PIC: <span className={`font-medium ${d.picId ? "text-foreground/80" : "text-red-600"}`}>{d.picNama || "(Belum ditetapkan)"}</span></span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-foreground">{formatDate(d.tenggatWaktu, "dd MMM yyyy")}</p>
                          <p className="text-[11px] text-muted-foreground">{formatDate(d.tenggatWaktu, "HH:mm")} WIB</p>
                          <div className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${
                            d.status === "SELESAI_TEPAT" ? "bg-emerald-50 text-emerald-700" :
                            d.status === "SELESAI_TERLAMBAT" || d.status === "BELUM_SELESAI" || cd.isOverdue ? "bg-red-50 text-red-700" :
                            "bg-amber-50 text-amber-700"
                          }`}>
                            <Clock className="h-3 w-3" />
                            {["SELESAI_TEPAT", "SELESAI_TERLAMBAT", "BELUM_SELESAI"].includes(d.status) ? (d.status === "SELESAI_TEPAT" ? "Selesai tepat waktu" : d.status === "SELESAI_TERLAMBAT" ? "Selesai terlambat" : "Lewat tenggat") : cd.text}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="w-36">
                            <div className="mb-1.5 flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">Capaian</span>
                              <span className="font-semibold text-foreground">{d.progress}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  d.progress >= 100 ? "bg-emerald-500" : d.progress >= 50 ? "bg-sky-500" : "bg-amber-500"
                                }`}
                                style={{ width: `${d.progress}%` }}
                              />
                            </div>
                            {d.kendala && (
                              <p className="mt-2 line-clamp-2 text-[10px] text-amber-700">
                                <span className="font-semibold">Kendala:</span> {d.kendala}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                            {STATUS_LABELS[d.status]}
                          </span>
                          {d.buktiPelaporan && (
                            <p className="mt-2 text-[10px] text-emerald-700">✓ Bukti terunggah</p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button size="sm" variant="outline" onClick={() => navigate(`/disposisi/${d.id}`)} className="gap-1.5">
                            <Eye className="h-3.5 w-3.5" /> Detail
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 p-3 lg:hidden">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Tidak ada disposisi yang cocok.
              </div>
            ) : (
              filtered.map((d) => {
                const cd = formatCountdown(d.tenggatWaktu);
                return (
                  <button
                    key={d.id}
                    onClick={() => navigate(`/disposisi/${d.id}`)}
                    className="w-full rounded-xl border border-border/60 bg-card p-4 text-left shadow-sm transition hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-muted-foreground">{d.nomorAgenda}</p>
                        <p className="mt-1 font-semibold text-foreground">{d.perihal}</p>
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[d.status]}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[d.status]}`} />
                        {STATUS_LABELS[d.status]}
                      </span>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SIFAT_BADGE_CLASSES[d.sifat] || ""}`}>{d.sifat}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <div><span className="block text-[10px] uppercase tracking-wide">PIC</span><span className="font-medium text-foreground/80">{d.picNama}</span></div>
                      <div><span className="block text-[10px] uppercase tracking-wide">Tenggat</span><span className="font-medium text-foreground/80">{formatDate(d.tenggatWaktu, "dd MMM yyyy")}</span></div>
                    </div>
                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-semibold text-foreground">{d.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className={`h-full rounded-full ${d.progress >= 100 ? "bg-emerald-500" : d.progress >= 50 ? "bg-sky-500" : "bg-amber-500"}`} style={{ width: `${d.progress}%` }} />
                      </div>
                    </div>
                    <div className={`mt-3 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${cd.isOverdue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                      <Clock className="h-3 w-3" /> {cd.text}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
