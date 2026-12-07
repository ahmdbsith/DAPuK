import { Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { UserProfile } from "@/types";

interface Props {
  q: string;
  onQChange: (v: string) => void;
  sortBy: "terbaru" | "tenggat";
  onSortChange: (v: "terbaru" | "tenggat") => void;
  showPicFilter: boolean;
  picFilter: string;
  onPicFilterChange: (v: string) => void;
  picUsers: UserProfile[];
}

export function DisposisiToolbar({ q, onQChange, sortBy, onSortChange, showPicFilter, picFilter, onPicFilterChange, picUsers }: Props) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <div className="relative xl:col-span-2">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => onQChange(e.target.value)} placeholder="Cari agenda, surat, perihal, asal, PIC..." className="pl-9" />
      </div>
      <div>
        <Select
          value={sortBy}
          onChange={(v) => onSortChange(v as "terbaru" | "tenggat")}
          options={[
            { value: "terbaru", label: "Urutkan: Terbaru" },
            { value: "tenggat", label: "Urutkan: Tenggat Terdekat" },
          ]}
          aria-label="Urutkan"
        />
      </div>
      {showPicFilter ? (
        <div>
          <Select
            value={picFilter}
            onChange={onPicFilterChange}
            options={[{ value: "ALL", label: "Semua PIC" }, ...picUsers.map((u) => ({ value: u.id, label: u.nama }))]}
            aria-label="Filter PIC"
          />
        </div>
      ) : (
        <div className="hidden xl:flex items-center gap-2 rounded-lg border border-dashed border-border px-3 text-xs text-muted-foreground">
          <Filter className="h-4 w-4" /> Filter PIC tersedia untuk Admin/Pimpinan
        </div>
      )}
    </div>
  );
}
