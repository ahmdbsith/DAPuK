import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Trash2, Eye, EyeOff, Filter, AlertTriangle, Info, CheckCircle2, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatDateTime, formatRelative } from "@/lib/utils/format";
import { subscribeNotifications, markNotificationRead, markNotificationUnread, markAllNotificationsRead, deleteNotification, type DapukNotification } from "@/services/notifications";
import { toast } from "@/hooks/useToast";

type ReadFilter = "ALL" | "UNREAD" | "READ";
type TypeFilter = "ALL" | DapukNotification["type"];

function typeLabel(type: DapukNotification["type"]) {
  switch (type) {
    case "SUCCESS": return "Sukses";
    case "WARNING": return "Perhatian";
    case "ERROR": return "Penting";
    default: return "Info";
  }
}

function TypeIcon({ type }: { type: DapukNotification["type"] }) {
  if (type === "SUCCESS") return <CheckCircle2 className="h-4 w-4" />;
  if (type === "WARNING") return <AlertTriangle className="h-4 w-4" />;
  if (type === "ERROR") return <XCircle className="h-4 w-4" />;
  return <Info className="h-4 w-4" />;
}

function typeTone(type: DapukNotification["type"]) {
  switch (type) {
    case "SUCCESS": return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60";
    case "WARNING": return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60";
    case "ERROR": return "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60";
    default: return "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900/60";
  }
}

export function NotifikasiPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<DapukNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [readFilter, setReadFilter] = useState<ReadFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [query, setQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<DapukNotification | null>(null);

  useEffect(() => {
    if (!profile?.id) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeNotifications(profile.id, (next) => {
      setItems(next);
      setLoading(false);
    }, () => setLoading(false));
    return () => { try { unsub(); } catch { /* noop */ } };
  }, [profile?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (readFilter === "UNREAD" && item.readAt) return false;
      if (readFilter === "READ" && !item.readAt) return false;
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, readFilter, typeFilter, query]);

  const unreadIds = useMemo(() => items.filter((i) => !i.readAt).map((i) => i.id), [items]);
  const unreadCount = unreadIds.length;

  const handleMarkAll = async () => {
    if (!unreadIds.length) return;
    await markAllNotificationsRead(unreadIds);
    toast({ title: "Notifikasi diperbarui", description: "Semua notifikasi ditandai sudah dibaca.", variant: "success" });
  };

  const handleToggleRead = async (item: DapukNotification) => {
    if (item.readAt) await markNotificationUnread(item.id);
    else await markNotificationRead(item.id);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteNotification(confirmDelete.id);
    toast({ title: "Notifikasi dihapus", description: "Notifikasi berhasil dihapus.", variant: "default" });
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-5">
      <section className="space-y-3" aria-labelledby="notification-summary-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="notification-summary-title" className="text-sm font-bold text-foreground">Ringkasan Notifikasi</h2>
          <Button variant="outline" onClick={handleMarkAll} disabled={unreadCount === 0} className="gap-2">
            <CheckCheck className="h-4 w-4" /> Tandai semua dibaca
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Card className="border-border/60">
            <CardContent className="p-2.5 sm:p-4">
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">Total</p>
              <p className="mt-1 text-xl font-black leading-none text-foreground sm:mt-1.5 sm:text-3xl">{items.length}</p>
            </CardContent>
          </Card>
          <Card className="border-amber-200 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/30">
            <CardContent className="p-2.5 sm:p-4">
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-amber-700 dark:text-amber-300 sm:text-xs">Belum Dibaca</p>
              <p className="mt-1 text-xl font-black leading-none text-amber-700 dark:text-amber-300 sm:mt-1.5 sm:text-3xl">{unreadCount}</p>
            </CardContent>
          </Card>
          <Card className="border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <CardContent className="p-2.5 sm:p-4">
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-emerald-700 dark:text-emerald-300 sm:text-xs">Sudah Dibaca</p>
              <p className="mt-1 text-xl font-black leading-none text-emerald-700 dark:text-emerald-300 sm:mt-1.5 sm:text-3xl">{items.length - unreadCount}</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="h-4 w-4 text-primary" /> Daftar Notifikasi
            </CardTitle>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="relative col-span-2 sm:col-span-1">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari notifikasi..."
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 pl-9 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring/30"
                />
              </div>
              <Select
                value={readFilter}
                onChange={(v) => setReadFilter(v as ReadFilter)}
                aria-label="Filter baca"
                options={[
                  { value: "ALL", label: "Semua status baca" },
                  { value: "UNREAD", label: "Belum dibaca" },
                  { value: "READ", label: "Sudah dibaca" },
                ]}
              />
              <Select
                value={typeFilter}
                onChange={(v) => setTypeFilter(v as TypeFilter)}
                aria-label="Filter tipe"
                options={[
                  { value: "ALL", label: "Semua tipe" },
                  { value: "INFO", label: "Info" },
                  { value: "WARNING", label: "Perhatian" },
                  { value: "SUCCESS", label: "Sukses" },
                  { value: "ERROR", label: "Penting" },
                ]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Memuat notifikasi...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <Bell className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">Tidak ada notifikasi</p>
              <p className="mt-1 text-xs text-muted-foreground">Notifikasi baru akan muncul di sini saat ada aktivitas disposisi.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {filtered.map((item) => (
                <div key={item.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between ${!item.readAt ? "bg-primary/[0.02]" : ""}`}>
                  <div className="flex min-w-0 items-start gap-3">
                    <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${typeTone(item.type)}`}>
                      <TypeIcon type={item.type} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-semibold ${item.readAt ? "text-foreground/80" : "text-foreground"}`}>{item.title}</p>
                        {!item.readAt && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">Baru</span>}
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeTone(item.type)}`}>{typeLabel(item.type)}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span>{formatRelative(item.createdAt)}</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                        {item.readAt && <span>Dibaca: {formatDateTime(item.readAt)}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-end gap-2 sm:justify-start sm:pl-4">
                    {item.route && (
                      <Button variant="outline" size="sm" onClick={() => { if (!item.readAt) void markNotificationRead(item.id); navigate(item.route || "/dashboard"); }}>
                        Buka
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" aria-label={item.readAt ? "Tandai belum dibaca" : "Tandai dibaca"} onClick={() => void handleToggleRead(item)}>
                      {item.readAt ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Hapus notifikasi" onClick={() => setConfirmDelete(item)} className="text-muted-foreground hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(open) => { if (!open) setConfirmDelete(null); }}
        title="Hapus notifikasi?"
        description="Notifikasi ini akan dihapus dari daftar Anda."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
