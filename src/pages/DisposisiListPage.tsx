import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { STATUS_LABELS } from "@/constants";
import type { DisposisiStatus } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DisposisiStatusPills, type StatusFilter } from "@/components/disposisi-list/DisposisiStatusPills";
import { DisposisiToolbar } from "@/components/disposisi-list/DisposisiToolbar";
import { DisposisiTable } from "@/components/disposisi-list/DisposisiTable";
import { DisposisiMobileList } from "@/components/disposisi-list/DisposisiMobileList";

export function DisposisiListPage() {
  const { profile } = useAuth();
  const { visibleDisposisi, users } = useDapuk();
  const navigate = useNavigate();
  const role = profile?.role ?? "PIC";

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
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

      <DisposisiStatusPills value={statusFilter} counts={counts} onChange={setStatusFilter} />

      <Card className="border-border/60">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="space-y-4">
            <CardTitle className="text-sm font-semibold">
              {filtered.length} disposisi {statusFilter !== "ALL" ? `• ${STATUS_LABELS[statusFilter as DisposisiStatus]}` : ""}
            </CardTitle>
            <DisposisiToolbar
              q={q}
              onQChange={setQ}
              sortBy={sortBy}
              onSortChange={setSortBy}
              showPicFilter={role !== "PIC"}
              picFilter={picFilter}
              onPicFilterChange={setPicFilter}
              picUsers={picUsers}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DisposisiTable items={filtered} onOpen={(id) => navigate(`/disposisi/${id}`)} />
          <DisposisiMobileList items={filtered} onOpen={(id) => navigate(`/disposisi/${id}`)} />
        </CardContent>
      </Card>
    </div>
  );
}
