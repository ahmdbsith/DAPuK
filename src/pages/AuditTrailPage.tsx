import { useMemo, useState } from "react";
import { Search, History, Filter } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { ROLE_LABELS } from "@/constants";
import { formatDateTime, formatRelative } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ActivityLog, UserProfile } from "@/types";

const ACTION_LABELS: Record<string, string> = {
  CREATE: "Buat Disposisi",
  VERIFY: "Verifikasi/Assign",
  READ: "Dibaca",
  STATUS: "Ubah Status",
  PROGRESS: "Update Progress",
  COMPLETE: "Selesai/Upload Bukti",
  USER_CREATE: "Buat Pengguna",
  USER_UPDATE: "Ubah Pengguna",
  USER_DELETE: "Hapus Pengguna",
};

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  VERIFY: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300",
  READ: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  STATUS: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  PROGRESS: "bg-violet-100 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
  COMPLETE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  USER_CREATE: "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300",
  USER_UPDATE: "bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300",
  USER_DELETE: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
};

function dayKey(ts: string) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "Tanggal tidak valid";
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function getAccountLabel(user: UserProfile) {
  const name = user.displayName || user.nama || user.username || "Pengguna";
  return user.username && user.username !== name ? `${name} (@${user.username})` : name;
}

function getActivityDescription(activity: ActivityLog, users: UserProfile[]) {
  const verb = activity.action === "USER_UPDATE"
    ? "Memperbarui akun"
    : activity.action === "USER_DELETE"
      ? "Menghapus akun"
      : null;
  const legacyTargetId = verb && (activity.description || "").match(/^.+ akun (.+)\.$/)?.[1];
  if (!verb || !legacyTargetId) return activity.description || "Aktivitas tercatat.";

  const target = users.find((user) => user.id === legacyTargetId);
  if (target) return `${verb} ${getAccountLabel(target)}.`;
  return /^[A-Za-z0-9_-]{20,}$/.test(legacyTargetId)
    ? `${verb} (profil akun sudah tidak tersedia).`
    : activity.description || "Aktivitas tercatat.";
}

export function AuditTrailPage() {
  const { profile } = useAuth();
  const { activities, visibleDisposisi, users } = useDapuk();
  const role = profile?.role ?? "PIC";
  const [q, setQ] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [userFilter, setUserFilter] = useState("ALL");

  const base = useMemo(() => {
    const scopedActivities = role === "PIC"
      ? activities.filter((a) => a.userId === profile?.id || visibleDisposisi.some((d) => d.id === a.disposisiId))
      : activities;
    return scopedActivities.map((activity) => {
      const actor = users.find((user) => user.id === activity.userId);
      return {
        ...activity,
        userName: activity.userName?.trim()
          || (activity.userId === profile?.id ? profile?.displayName || profile?.nama : "")
          || actor?.displayName
          || actor?.nama
          || actor?.username
          || "Akun tidak tersedia",
        description: getActivityDescription(activity, users),
      };
    });
  }, [activities, role, profile, users, visibleDisposisi]);

  const userOptions = useMemo(() => {
    const names = Array.from(new Set(base.map((a) => a.userName).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    return [{ value: "ALL", label: "Semua Pengguna" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [base]);

  const actionOptions = useMemo(() => {
    const actions = Array.from(new Set(base.map((a) => a.action).filter(Boolean)));
    return [{ value: "ALL", label: "Semua Aktivitas" }, ...actions.map((a) => ({ value: a, label: ACTION_LABELS[a] || a }))];
  }, [base]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return base.filter((a) => {
      if (actionFilter !== "ALL" && a.action !== actionFilter) return false;
      if (userFilter !== "ALL" && a.userName !== userFilter) return false;
      if (!term) return true;
      return `${a.userName} ${a.description} ${a.action} ${ROLE_LABELS[a.userRole] || ""}`.toLowerCase().includes(term);
    });
  }, [base, q, actionFilter, userFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const a of visible) {
      const k = dayKey(a.timestamp);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(a);
    }
    return Array.from(map.entries());
  }, [visible]);

  return (
    <div className="space-y-5">
      <Card className="border-border/60">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <CardTitle className="text-sm font-semibold">{visible.length} aktivitas</CardTitle>
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari aktivitas..." className="pl-9" />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Pengguna</label>
                <Select value={userFilter} onChange={setUserFilter} options={userOptions} aria-label="Filter pengguna" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Jenis Aktivitas</label>
                <Select value={actionFilter} onChange={setActionFilter} options={actionOptions} aria-label="Filter jenis aktivitas" />
              </div>
              <div className="flex items-end">
                <div className="flex h-10 w-full items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 text-xs text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" />
                  <span>Filter aktif: {[userFilter !== "ALL" ? 1 : 0, actionFilter !== "ALL" ? 1 : 0, q.trim() ? 1 : 0].reduce((a,b)=>a+b,0)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {visible.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <History className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="font-semibold text-foreground">Belum ada aktivitas</p>
              <p className="mt-1 text-sm text-muted-foreground">Aktivitas akan muncul saat pengguna melakukan tindakan pada disposisi.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground dark:bg-muted/30">
                    <th scope="col" className="w-14 px-4 py-3 text-center">No</th>
                    <th className="px-4 py-3">Waktu</th>
                    <th className="w-[230px] px-4 py-3">Pengguna</th>
                    <th className="w-[96px] px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Aktivitas</th>
                    <th className="px-4 py-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {grouped.map(([day, items], groupIndex) => (
                    <FragmentGroup
                      key={day}
                      day={day}
                      items={items}
                      rowOffset={grouped.slice(0, groupIndex).reduce((count, [, previousItems]) => count + previousItems.length, 0)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FragmentGroup({ day, items, rowOffset }: { day: string; items: ActivityLog[]; rowOffset: number }) {
  return (
    <>
      <tr className="border-y border-border/50 bg-muted/30">
        <td colSpan={6} className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {day} <span className="ml-1 font-semibold normal-case text-muted-foreground/80">({items.length} aktivitas)</span>
        </td>
      </tr>
      {items.map((a, index) => (
        <tr key={a.id} className="border-b border-border/40 align-top hover:bg-muted/20">
          <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{rowOffset + index + 1}</td>
          <td className="whitespace-nowrap px-4 py-3">
            <p className="text-xs font-medium text-foreground">{formatDateTime(a.timestamp)}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{formatRelative(a.timestamp)}</p>
          </td>
          <td className="min-w-[230px] px-4 py-3">
            <div className="flex items-start gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-[10px] font-bold text-white">
                {(a.userName || "A").charAt(0).toUpperCase()}
              </div>
              <span
                className="line-clamp-3 min-w-0 break-words font-medium leading-snug text-foreground"
                title={a.userName}
              >
                {a.userName}
              </span>
            </div>
          </td>
          <td className="whitespace-nowrap px-4 py-3">
            <span className="inline-block whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {ROLE_LABELS[a.userRole] || a.userRole}
            </span>
          </td>
          <td className="px-4 py-3">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${ACTION_COLORS[a.action] || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
              {ACTION_LABELS[a.action] || a.action}
            </span>
          </td>
          <td className="min-w-[260px] px-4 py-3 text-sm text-muted-foreground">{a.description}</td>
        </tr>
      ))}
    </>
  );
}
