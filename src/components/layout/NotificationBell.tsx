import { useEffect, useMemo, useState } from "react";
import { Bell, Clock, AlertTriangle, FilePlus2, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { formatRelative } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { subscribeNotifications, markAllNotificationsRead, markNotificationRead, type DapukNotification } from "@/services/notifications";

type Notif = {
  id: string;
  title: string;
  desc: string;
  tone: "red" | "amber" | "blue" | "green";
  to: string;
  time: string;
  readAt?: string | null;
  source?: "remote" | "local";
  remoteId?: string;
};

export function NotificationBell() {
  const { profile } = useAuth();
  const { visibleDisposisi, disposisi } = useDapuk();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [previousCount, setPreviousCount] = useState(0);
  const [remoteItems, setRemoteItems] = useState<DapukNotification[]>([]);

  useEffect(() => {
    if (!profile?.id) return;
    return subscribeNotifications(profile.id, setRemoteItems, () => setRemoteItems([]));
  }, [profile?.id]);
  const role = profile?.role ?? "PIC";

  const items = useMemo<Notif[]>(() => {
    const now = Date.now();
    const list = role === "PIC" ? visibleDisposisi : disposisi;
    const out: Notif[] = [];

    for (const d of list) {
      const deadline = new Date(d.tenggatWaktu).getTime();
      const diffHours = (deadline - now) / (1000 * 60 * 60);
      if (d.kendala.trim() && role !== "PIC") {
        out.push({
          id: `kendala-${d.id}`,
          title: "Kendala membutuhkan perhatian",
          desc: `${d.picNama} — ${d.kendala}`,
          tone: "red",
          to: `/disposisi/${d.id}`,
          time: d.updatedAt,
        });
      }
      if (d.status === "BELUM_DIBACA" && (role !== "PIC" || d.picId === profile?.id)) {
        out.push({
          id: `unread-${d.id}`,
          title: "Disposisi belum dibaca",
          desc: d.perihal,
          tone: "red",
          to: `/disposisi/${d.id}`,
          time: d.createdAt,
        });
      }
      if ((d.status === "BELUM_DIBACA" || d.status === "DIBACA" || d.status === "PROSES") && diffHours < 0) {
        out.push({
          id: `overdue-${d.id}`,
          title: "Tenggat terlewat",
          desc: d.perihal,
          tone: "red",
          to: `/disposisi/${d.id}`,
          time: d.tenggatWaktu,
        });
      } else if ((d.status === "BELUM_DIBACA" || d.status === "DIBACA" || d.status === "PROSES") && diffHours <= 24) {
        out.push({
          id: `soon-${d.id}`,
          title: "Tenggat < 24 jam",
          desc: d.perihal,
          tone: "amber",
          to: `/disposisi/${d.id}`,
          time: d.tenggatWaktu,
        });
      }
      if (d.status === "SELESAI_TEPAT" || d.status === "SELESAI_TERLAMBAT") {
        // include recent completions only for admin/pimpinan
        if (role !== "PIC" && d.selesaiAt && now - new Date(d.selesaiAt).getTime() < 1000 * 60 * 60 * 48) {
          out.push({
            id: `done-${d.id}`,
            title: d.status === "SELESAI_TEPAT" ? "Selesai tepat waktu" : "Selesai terlambat",
            desc: `${d.picNama} — ${d.perihal}`,
            tone: d.status === "SELESAI_TEPAT" ? "green" : "amber",
            to: `/disposisi/${d.id}`,
            time: d.selesaiAt,
          });
        }
      }
    }

    // dedupe by id and sort
    const seen = new Set<string>();
    return out
      .filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true)))
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 10);
  }, [visibleDisposisi, disposisi, role, profile?.id]);

  const remoteNotifs: Notif[] = remoteItems.map((item) => ({ id: `remote-${item.id}`, remoteId: item.id, source: "remote" as const, readAt: item.readAt ?? null, title: item.title, desc: item.description, tone: item.type === "ERROR" ? "red" : item.type === "WARNING" ? "amber" : item.type === "SUCCESS" ? "green" : "blue", to: item.route || "/dashboard", time: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString() }));
  const mergedItems = [...remoteNotifs, ...items].filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index).slice(0, 20);
  const unreadRemoteIds = remoteNotifs.filter((i) => !i.readAt).map((i) => i.remoteId!).filter(Boolean);
  const count = unreadRemoteIds.length > 0 ? unreadRemoteIds.length : mergedItems.filter((i) => i.tone === "red" || i.tone === "amber").length;

  useEffect(() => {
    if (count > previousCount && previousCount >= 0) {
      try { window.dispatchEvent(new CustomEvent("dapuk-notification", { detail: { count } })); } catch { /* browser tanpa CustomEvent */ }
    }
    setPreviousCount(count);
  }, [count, previousCount]);

  useEffect(() => {
    if (!open) return;
    const ids = remoteItems.filter((i) => !i.readAt).map((i) => i.id);
    if (ids.length) void markAllNotificationsRead(ids);
  }, [open, remoteItems]);

  const iconTone = (tone: Notif["tone"]) => {
    if (tone === "red") return "bg-red-100 text-red-700";
    if (tone === "amber") return "bg-amber-100 text-amber-700";
    if (tone === "green") return "bg-emerald-100 text-emerald-700";
    return "bg-blue-100 text-blue-700";
  };

  const Icon = ({ tone }: { tone: Notif["tone"] }) => {
    if (tone === "red") return <AlertTriangle className="h-4 w-4" />;
    if (tone === "amber") return <Clock className="h-4 w-4" />;
    if (tone === "green") return <CheckCircle2 className="h-4 w-4" />;
    return <FilePlus2 className="h-4 w-4" />;
  };

  return (
    <div className="relative">
      <Button variant="outline" size="icon" onClick={() => setOpen((v) => !v)} className="relative h-10 w-10 shrink-0 rounded-lg border-border/60 bg-background/80" aria-label="Notifikasi">
        <Bell className="h-4 w-4 text-muted-foreground" />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-card">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-[min(340px,calc(100vw-1.5rem))] rounded-xl border border-border/60 bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-foreground">Notifikasi</p>
                <p className="text-[11px] text-muted-foreground">Pengingat tenggat & aktivitas disposisi</p>
              </div>
              <div className="flex items-center gap-2">
                {count > 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">{count} baru</span>}
                {unreadRemoteIds.length > 0 && (
                  <button type="button" onClick={() => void markAllNotificationsRead(unreadRemoteIds)} className="text-[10px] font-semibold text-primary hover:underline">Tandai dibaca</button>
                )}
              </div>
            </div>
            <div className="max-h-[360px] overflow-y-auto p-2">
              {mergedItems.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-muted-foreground">Tidak ada notifikasi saat ini.</div>
              ) : mergedItems.map((n) => (
                <button
                  key={n.id}
                  onClick={() => { if (n.source === "remote" && n.remoteId && !n.readAt) void markNotificationRead(n.remoteId); setOpen(false); navigate(n.to); }}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted/50 ${n.source === "remote" && !n.readAt ? "bg-primary/[0.03]" : ""}`}
                >
                  <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconTone(n.tone)}`}>
                    <Icon tone={n.tone} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">{n.title}</p>
                      {n.source === "remote" && !n.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{n.desc}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{formatRelative(n.time)}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="border-t border-border/50 p-2">
              <button onClick={() => { setOpen(false); navigate('/disposisi'); }} className="w-full rounded-lg px-3 py-2 text-xs font-semibold text-primary hover:bg-muted/50">
                Lihat semua disposisi
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
