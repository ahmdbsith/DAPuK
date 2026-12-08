import { Eye, Clock, FileText } from "lucide-react";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, STATUS_DOT_CLASSES, SIFAT_BADGE_CLASSES } from "@/constants";
import type { Disposisi } from "@/types";
import { formatDate, formatCountdown } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";

interface Props {
  items: Disposisi[];
  onOpen: (id: string) => void;
}

export function DisposisiTable({ items, onOpen }: Props) {
  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full min-w-[1020px] text-sm">
        <thead>
          <tr className="border-b border-border/60 bg-muted/60 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
            <th className="px-4 py-3">No. Agenda / Surat</th>
            <th className="px-4 py-3">Perihal & PIC</th>
            <th className="px-4 py-3">Tenggat Waktu</th>
            <th className="px-4 py-3">Progress</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-14 text-center">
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
            items.map((d, index) => {
              const cd = formatCountdown(d.tenggatWaktu);
              return (
                <tr key={d.id} className="border-b border-border/40 align-top transition hover:bg-muted/40">
                  <td className="px-4 py-4 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-foreground">{d.nomorAgenda}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{d.nomorSurat}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDate(d.tanggalDisposisi, "dd MMM yyyy")}</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-3 font-semibold text-foreground">{d.perihal}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">Asal: {d.asalSurat}</p>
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
                    <div className={`mt-2 inline-flex max-w-[170px] items-start gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${
                      d.status === "SELESAI_TEPAT" ? "bg-emerald-50 text-emerald-700" :
                      d.status === "SELESAI_TERLAMBAT" || d.status === "BELUM_SELESAI" || cd.isOverdue ? "bg-red-50 text-red-700" :
                      "bg-amber-50 text-amber-700"
                    }`}>
                      <Clock className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className="line-clamp-2">
                        {["SELESAI_TEPAT", "SELESAI_TERLAMBAT", "BELUM_SELESAI"].includes(d.status)
                          ? (d.status === "SELESAI_TEPAT" ? "Selesai tepat waktu" : d.status === "SELESAI_TERLAMBAT" ? "Selesai terlambat" : "Lewat tenggat")
                          : cd.text}
                      </span>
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
                  <td className="px-4 py-4 text-center">
                    <Button size="sm" variant="outline" onClick={() => onOpen(d.id)} className="gap-1.5">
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
  );
}
