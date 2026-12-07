import { useMemo, useState } from "react";
import { FileSearch, Plus, Search, SlidersHorizontal, Download, Printer } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDapuk } from "@/context/DapukContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils/format";
import { PrintPreviewDialog } from "@/components/shared/PrintPreviewDialog";

export function SuratMasukPage() {
  const navigate = useNavigate();
  const { visibleDisposisi } = useDapuk();
  const { profile } = useAuth();
  const canCreate = profile?.role === "ADMIN" || profile?.role === "PIMPINAN";
  const [query, setQuery] = useState("");
  const [printOpen, setPrintOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return visibleDisposisi.filter((item) =>
      !needle || [item.nomorSurat, item.asalSurat, item.perihal, item.nomorAgenda].join(" ").toLowerCase().includes(needle)
    );
  }, [visibleDisposisi, query]);

  const exportCsv = () => {
    const rows = filtered.map((item, index) => [index + 1, item.nomorSurat, item.tanggalSurat, item.asalSurat, item.perihal, item.nomorAgenda]);
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [["No", "Nomor Surat", "Tanggal", "Asal Surat", "Perihal", "Nomor Agenda"], ...rows]
      .map((row) => row.map(escape).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `register-surat-masuk-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Tata Naskah Dinas</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Surat Masuk & Disposisi</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola surat masuk yang menjadi sumber disposisi dan tindak lanjut Kecamatan Sampung.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Button variant="outline" onClick={exportCsv} className="h-10 gap-2 px-4">
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" onClick={() => setPrintOpen(true)} className="h-10 gap-2 px-4">
            <Printer className="h-4 w-4" /> Cetak
          </Button>
          {canCreate && (
            <Button onClick={() => navigate("/disposisi/baru")} className="h-10 gap-2 px-4">
              <Plus className="h-4 w-4" /> Buat Disposisi
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileSearch className="h-4 w-4 text-primary" /> Register Surat Terhubung
            </CardTitle>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nomor, asal, perihal…" className="pl-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Nomor Surat</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Asal Surat</th>
                  <th className="px-4 py-3">Perihal</th>
                  <th className="px-4 py-3">Disposisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="cursor-pointer hover:bg-muted/30" onClick={() => navigate(`/disposisi/${item.id}`)}>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{item.nomorSurat}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(item.tanggalSurat)}</td>
                    <td className="px-4 py-3">{item.asalSurat}</td>
                    <td className="min-w-[240px] px-4 py-3">{item.perihal}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{item.nomorAgenda}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">
              <SlidersHorizontal className="mx-auto mb-2 h-6 w-6" />
              Tidak ada surat yang sesuai filter.
            </div>
          )}
        </CardContent>
      </Card>

      <PrintPreviewDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        title="Register Surat Masuk"
        subtitle={`Total: ${filtered.length} surat • Filter: ${query.trim() ? `"${query.trim()}"` : "Semua"}`}
        documentTitle="Register Surat Masuk - DAPuK"
      >
        <table>
          <thead>
            <tr>
              <th style={{ width: "36px" }}>No</th>
              <th>Nomor Surat</th>
              <th style={{ width: "90px" }}>Tanggal</th>
              <th>Asal Surat</th>
              <th>Perihal</th>
              <th style={{ width: "110px" }}>No. Agenda</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item, index) => (
              <tr key={item.id}>
                <td style={{ textAlign: "center" }}>{index + 1}</td>
                <td>{item.nomorSurat}</td>
                <td>{formatDate(item.tanggalSurat)}</td>
                <td>{item.asalSurat}</td>
                <td>{item.perihal}</td>
                <td><span className="badge">{item.nomorAgenda}</span></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>Tidak ada data.</td>
              </tr>
            )}
          </tbody>
        </table>
      </PrintPreviewDialog>
    </div>
  );
}
