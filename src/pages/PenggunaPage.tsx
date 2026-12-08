import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserRound,
  Users,
  UserX,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { deleteManagedUser } from "@/services/userAdminApi";
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from "@/constants";
import type { UserRole, UserProfile } from "@/types";
import { sortUsersByHierarchy } from "@/lib/utils/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navigate } from "react-router-dom";
import { toast } from "@/hooks/useToast";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { uploadPhotoToCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { patchDoc } from "@/lib/firebase/firestore";

const roleIcon: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  PIMPINAN: ShieldCheck,
  ADMIN: UserCog,
  PIC: UserRound,
};

const roleTone: Record<UserRole, string> = {
  PIMPINAN: "border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  ADMIN: "border-sky-200 bg-sky-100 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300",
  PIC: "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
};

const roleToneSoft: Record<UserRole, string> = {
  PIMPINAN: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-300",
  ADMIN: "bg-sky-50 text-sky-600 dark:bg-sky-950/30 dark:text-sky-300",
  PIC: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300",
};

const emptyForm = {
  id: "",
  nama: "",
  nip: "",
  jabatan: "",
  unitKerja: "Kecamatan Sampung",
  role: "PIC" as UserRole,
  username: "",
  password: "",
  isActive: true,
  avatar: "",
};

type StatusFilter = "ALL" | "AKTIF" | "NONAKTIF";

export function PenggunaPage() {
  const { profile } = useAuth();
  const { users, disposisi, upsertUser, toggleUserActive } = useDapuk();
  const role = profile?.role ?? "PIC";
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showFormPass, setShowFormPass] = useState(false);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canManage = role === "ADMIN";
  const groups: UserRole[] = ["PIMPINAN", "ADMIN", "PIC"];

  const stats = useMemo(() => {
    const active = users.filter((u) => u.isActive).length;
    return {
      total: users.length,
      active,
      inactive: users.length - active,
      byRole: groups.reduce<Record<UserRole, number>>((acc, r) => {
        acc[r] = users.filter((u) => u.role === r).length;
        return acc;
      }, { PIMPINAN: 0, ADMIN: 0, PIC: 0 }),
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = users.filter((u) => {
      const matchesQuery =
        !q ||
        [u.displayName, u.username, u.nip, u.jabatan, u.unitKerja].some((v) =>
          (v || "").toLowerCase().includes(q),
        );
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const matchesStatus =
        statusFilter === "ALL" || (statusFilter === "AKTIF" ? u.isActive : !u.isActive);
      return matchesQuery && matchesRole && matchesStatus;
    });
    return sortUsersByHierarchy(filtered);
  }, [users, query, roleFilter, statusFilter]);

  if (role === "PIC") return <Navigate to="/dashboard" replace />;

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(false);
    setShowForm(false);
    setAvatarPreview(null);
    setShowFormPass(false);
  };

  const startAdd = () => {
    setForm(emptyForm);
    setEditing(false);
    setAvatarPreview(null);
    setShowFormPass(false);
    setShowForm(true);
  };

  const startEdit = (u: UserProfile) => {
    setForm({
      id: u.id,
      nama: u.displayName,
      nip: u.nip || "",
      jabatan: u.jabatan || "",
      unitKerja: u.unitKerja || "Kecamatan Sampung",
      role: u.role,
      username: u.username,
      password: "",
      isActive: u.isActive,
      avatar: u.avatar || "",
    });
    setAvatarPreview(u.avatar || null);
    setShowFormPass(false);
    setEditing(true);
    setShowForm(true);
  };

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isCloudinaryConfigured) {
      toast({ title: "Cloudinary belum dikonfigurasi", description: "Upload foto belum tersedia.", variant: "destructive" });
      return;
    }
    if (!editing || !form.id) {
      toast({ title: "Simpan akun dulu", description: "Foto profil bisa diunggah setelah akun dibuat, lalu buka menu Ubah.", variant: "default" });
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setAvatarPreview(localUrl);
    setAvatarBusy(true);
    try {
      const uploaded = await uploadPhotoToCloudinary(file, "dapuk/avatars");
      await patchDoc("dapuk_users", form.id, { avatar: uploaded.secure_url });
      setAvatarPreview(uploaded.secure_url ?? null);
      setForm((f) => ({ ...f, avatar: uploaded.secure_url ?? "" }));
      toast({ title: "Foto diperbarui", description: "Foto profil pengguna berhasil disimpan.", variant: "success" });
    } catch (error) {
      setAvatarPreview(form.avatar || null);
      toast({ title: "Gagal mengunggah foto", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setAvatarBusy(false);
    }
  };

  const save = async () => {
    if (!form.nama.trim() || !form.username.trim()) {
      toast({ title: "Data belum lengkap", description: "Nama dan username wajib diisi.", variant: "destructive" });
      return;
    }
    if (!editing && (!form.password || form.password.length < 6)) {
      toast({ title: "Password belum valid", description: "Password minimal 6 karakter untuk akun baru.", variant: "destructive" });
      return;
    }
    if (editing && form.password && form.password.length < 6) {
      toast({ title: "Password belum valid", description: "Password baru minimal 6 karakter.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const username = form.username.trim().toLowerCase();
      const res = await upsertUser({
        ...form,
        username,
        // Email login internal mengikuti username agar konsisten dengan autentikasi.
        email: username.includes("@") ? username : `${username}@dapuk.sampung`,
        id: editing ? form.id : undefined,
      });
      if (!res.ok) {
        toast({ title: "Gagal menyimpan", description: res.error, variant: "destructive" });
        return;
      }
      toast({ title: editing ? "Pengguna diperbarui" : "Pengguna ditambahkan", description: "Data akun berhasil disimpan.", variant: "success" });
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteManagedUser(confirmDelete.id);
      toast({ title: "Akun dihapus", description: "Akun pengguna berhasil dihapus.", variant: "success" });
      setConfirmDelete(null);
    } catch (error) {
      toast({ title: "Gagal menghapus akun", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = async (u: UserProfile) => {
    setBusyUserId(u.id);
    const result = await toggleUserActive(u.id);
    setBusyUserId(null);
    if (!result.ok) {
      toast({ title: "Gagal mengubah status", description: result.error, variant: "destructive" });
      return;
    }
    toast({
      title: u.isActive ? "Akun dinonaktifkan" : "Akun diaktifkan",
      description: `Status akun ${u.displayName} berhasil diperbarui.`,
      variant: "success",
    });
  };

  const summaryCards: {
    key: string;
    label: string;
    value: number;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
  }[] = [
    {
      key: "total",
      label: "Total Akun",
      value: stats.total,
      hint: `${stats.active} aktif • ${stats.inactive} nonaktif`,
      icon: Users,
      tone: "bg-primary/10 text-primary",
    },
    ...groups.map((r) => ({
      key: r,
      label: ROLE_LABELS[r],
      value: stats.byRole[r],
      hint: ROLE_DESCRIPTIONS[r],
      icon: roleIcon[r],
      tone: roleToneSoft[r],
    })),
  ];

  return (
    <div className="space-y-5">
      {/* Ringkasan akun */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        {summaryCards.map((item) => (
          <Card key={item.key} title={item.hint} className="border-border/60">
            <CardContent className="flex items-start gap-2.5 p-3 sm:gap-3 sm:p-4">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${item.tone}`}>
                <item.icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium text-muted-foreground sm:text-xs">{item.label}</p>
                <p className="mt-0.5 text-xl font-extrabold leading-none text-foreground sm:text-2xl">{item.value}</p>
                <p className="mt-1 hidden line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:block">{item.hint}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle className="text-base font-semibold">Daftar Akun</CardTitle>
            {canManage && (
              <Button onClick={startAdd} className="h-10 shrink-0 gap-2 bg-primary px-4 text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" /> Tambah Pengguna
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Filter */}
          <div className="flex flex-col gap-2 border-y border-border/60 bg-muted/20 px-4 py-3 lg:flex-row lg:items-center">
            <div className="relative lg:flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama, username, NIP, jabatan, atau unit kerja..."
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Select
                value={roleFilter}
                onChange={(v) => setRoleFilter(v as "ALL" | UserRole)}
                options={[
                  { value: "ALL", label: "Semua Peran" },
                  { value: "PIMPINAN", label: "Pimpinan" },
                  { value: "ADMIN", label: "Administrator" },
                  { value: "PIC", label: "PIC" },
                ]}
                className="sm:w-44"
                aria-label="Filter peran"
              />
              <Select
                value={statusFilter}
                onChange={(v) => setStatusFilter(v as StatusFilter)}
                options={[
                  { value: "ALL", label: "Semua Status" },
                  { value: "AKTIF", label: "Aktif" },
                  { value: "NONAKTIF", label: "Nonaktif" },
                ]}
                className="sm:w-40"
                aria-label="Filter status"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Menampilkan <span className="font-semibold text-foreground">{filteredUsers.length}</span> dari{" "}
              <span className="font-semibold text-foreground">{users.length}</span> akun
            </span>
            {(query || roleFilter !== "ALL" || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setRoleFilter("ALL");
                  setStatusFilter("ALL");
                }}
                className="font-semibold text-primary hover:underline"
              >
                Reset filter
              </button>
            )}
          </div>

          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 border-t border-border/60 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Users className="h-6 w-6" />
              </span>
              <p className="text-sm font-semibold text-foreground">Tidak ada akun ditemukan</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Sesuaikan kata kunci atau filter peran/status untuk menemukan pengguna yang Anda cari.
              </p>
            </div>
          ) : (
            <>
              {/* Tabel desktop */}
              <div className="hidden overflow-x-auto border-t border-border/60 lg:block">
              <table className="w-full min-w-[1120px] table-fixed text-sm">
                <colgroup>
                  <col style={{ width: "6%" }} />
                  <col style={{ width: canManage ? "21%" : "25%" }} />
                  <col style={{ width: canManage ? "18%" : "25%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: canManage ? "9%" : "11%" }} />
                  <col style={{ width: canManage ? "12%" : "12%" }} />
                  <col style={{ width: canManage ? "8%" : "10%" }} />
                  {canManage && <col style={{ width: "15%" }} />}
                </colgroup>
                  <thead>
                    <tr className="bg-muted/40 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-center">No</th>
                    <th className="whitespace-nowrap px-4 py-3">Nama / NIP</th>
                    <th className="whitespace-nowrap px-4 py-3">Jabatan / Unit</th>
                    <th className="whitespace-nowrap px-4 py-3">Peran</th>
                    <th className="whitespace-nowrap px-4 py-3">Username</th>
                      <th className="px-4 py-3">Beban Disposisi</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    {canManage && <th className="whitespace-nowrap px-4 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u, index) => {
                      const total = u.role === "PIC" ? disposisi.filter((d) => d.picId === u.id).length : null;
                      const active =
                        u.role === "PIC"
                          ? disposisi.filter(
                              (d) => d.picId === u.id && ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status),
                            ).length
                          : null;
                      return (
                        <tr key={u.id} className="border-b border-border/40 align-middle transition-colors last:border-0 hover:bg-muted/30">
                          <td className="px-4 py-3 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {u.avatar ? (
                                <img src={u.avatar} alt={u.displayName} className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-border" />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">
                                  {(u.displayName || "U").charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground">{u.displayName}</p>
                                <p className="text-xs text-muted-foreground">NIP. {u.nip || "-"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="break-words leading-snug text-foreground">{u.jabatan || "-"}</p>
                            <p className="break-words text-xs leading-snug text-muted-foreground">{u.unitKerja || "-"}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${roleTone[u.role]}`}>
                              {ROLE_LABELS[u.role]}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            <span className="block truncate">{u.username}</span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {total !== null ? (
                              <span>
                                <span className="font-semibold text-foreground">{total}</span> total •{" "}
                                <span className="font-semibold text-amber-700 dark:text-amber-300">{active}</span> aktif
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                                u.isActive
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              <BadgeCheck className="h-3 w-3" /> {u.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          {canManage && (
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 w-8 p-0"
                                  onClick={() => startEdit(u)}
                                  aria-label={`Ubah akun ${u.displayName}`}
                                  title="Ubah akun"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 w-8 p-0"
                                  disabled={busyUserId === u.id || u.id === profile?.uid}
                                  onClick={() => void handleToggleActive(u)}
                                  aria-label={u.isActive ? `Nonaktifkan ${u.displayName}` : `Aktifkan ${u.displayName}`}
                                  title={
                                    u.id === profile?.uid
                                      ? "Akun sendiri tidak dapat dinonaktifkan"
                                      : u.isActive
                                        ? "Nonaktifkan akun"
                                        : "Aktifkan akun"
                                  }
                                >
                                  {u.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  disabled={u.id === profile?.uid}
                                  onClick={() => setConfirmDelete(u)}
                                  aria-label={`Hapus akun ${u.displayName}`}
                                  title={u.id === profile?.uid ? "Akun sendiri tidak dapat dihapus" : "Hapus akun"}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Daftar kartu mobile/tablet */}
              <div className="divide-y divide-border/50 border-t border-border/60 lg:hidden">
                {filteredUsers.map((u) => {
                  const total = u.role === "PIC" ? disposisi.filter((d) => d.picId === u.id).length : null;
                  const active =
                    u.role === "PIC"
                      ? disposisi.filter(
                          (d) => d.picId === u.id && ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status),
                        ).length
                      : null;
                  return (
                    <div key={u.id} className="space-y-3 p-4">
                      <div className="flex items-start gap-3">
                        {u.avatar ? (
                          <img src={u.avatar} alt={u.displayName} className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-border" />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-bold text-muted-foreground">
                            {(u.displayName || "U").charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{u.displayName}</p>
                          <p className="text-xs text-muted-foreground">NIP. {u.nip || "-"}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {u.jabatan || "-"} • {u.unitKerja || "-"}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                            u.isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {u.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 font-bold ${roleTone[u.role]}`}>
                          {ROLE_LABELS[u.role]}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-1 font-mono text-muted-foreground">@{u.username}</span>
                        {total !== null && (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                            <span className="font-semibold text-foreground">{total}</span> disposisi •{" "}
                            <span className="font-semibold text-amber-700 dark:text-amber-300">{active}</span> aktif
                          </span>
                        )}
                      </div>

                      {canManage && (
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => startEdit(u)}>
                            <Pencil className="h-3.5 w-3.5" /> Ubah
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5"
                            disabled={busyUserId === u.id || u.id === profile?.uid}
                            onClick={() => void handleToggleActive(u)}
                          >
                            {u.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            disabled={u.id === profile?.uid}
                            onClick={() => setConfirmDelete(u)}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Hapus
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={showForm} onOpenChange={(v) => { if (!v) resetForm(); }}>
        <DialogContent className="z-[100] max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto rounded-2xl p-0">
          <div className="border-b border-border/60 px-6 py-5">
            <DialogHeader>
              <DialogTitle>{editing ? "Ubah Pengguna" : "Tambah Pengguna Baru"}</DialogTitle>
              <DialogDescription>
                {editing
                  ? "Perbarui data akun, peran, dan status pengguna DAPuK."
                  : "Lengkapi data untuk membuat akun pengguna baru DAPuK."}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="space-y-5 px-6 py-5">
            {/* Avatar */}
            <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="relative shrink-0">
                {avatarPreview ? (
                  <img src={avatarPreview} alt={form.nama || "Avatar"} className="h-16 w-16 rounded-2xl object-cover ring-2 ring-border" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-black text-primary-foreground">
                    {(form.nama || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={avatarBusy || !editing}
                  className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-sm transition hover:bg-muted disabled:opacity-50"
                  aria-label="Ubah foto"
                  title={editing ? "Ubah foto" : "Simpan akun dulu untuk unggah foto"}
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarPick} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">Foto Profil</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {editing ? "Unggah foto profil agar akun mudah dikenali." : "Foto dapat ditambahkan setelah akun dibuat."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 h-8 gap-1.5"
                  onClick={() => fileRef.current?.click()}
                  disabled={avatarBusy || !editing}
                >
                  <ImagePlus className="h-3.5 w-3.5" /> {avatarBusy ? "Mengunggah..." : "Pilih Foto"}
                </Button>
              </div>
            </div>

            {/* Data pribadi */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <UserRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Data Pribadi</p>
                  <p className="text-[11px] text-muted-foreground">Identitas dan penempatan pengguna.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Nama Lengkap</label>
                  <Input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="Nama lengkap" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">NIP</label>
                  <Input value={form.nip} onChange={(e) => setForm({ ...form, nip: e.target.value })} placeholder="NIP" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Jabatan</label>
                  <Input value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} placeholder="Jabatan" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Unit Kerja</label>
                  <Input value={form.unitKerja} onChange={(e) => setForm({ ...form, unitKerja: e.target.value })} placeholder="Unit kerja" />
                </div>
              </div>
            </div>

            {/* Akun & akses */}
            <div className="border-t border-border/60 pt-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Akun & Akses</p>
                  <p className="text-[11px] text-muted-foreground">Peran, kredensial login, dan status akun.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Peran</label>
                  <Select
                    value={form.role}
                    onChange={(value) => setForm({ ...form, role: value as UserRole })}
                    options={[
                      { value: "PIMPINAN", label: "Pimpinan" },
                      { value: "ADMIN", label: "Administrator" },
                      { value: "PIC", label: "PIC" },
                    ]}
                    aria-label="Peran pengguna"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{ROLE_DESCRIPTIONS[form.role]}</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Username</label>
                  <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="username" />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">Digunakan untuk login ke aplikasi.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Password{" "}
                    {editing && <span className="font-normal text-muted-foreground">(kosongkan jika tidak diubah)</span>}
                  </label>
                  <div className="relative">
                    <Input
                      type={showFormPass ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder={editing ? "Password baru (opsional)" : "Minimal 6 karakter"}
                      autoComplete="new-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPass((v) => !v)}
                      className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      aria-label={showFormPass ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showFormPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">Status Akun</label>
                  <Select
                    value={form.isActive ? "aktif" : "nonaktif"}
                    onChange={(value) => setForm({ ...form, isActive: value === "aktif" })}
                    options={[
                      { value: "aktif", label: "Aktif" },
                      { value: "nonaktif", label: "Nonaktif" },
                    ]}
                    aria-label="Status akun"
                  />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">Akun nonaktif tidak dapat login.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-border/60 bg-background/95 px-6 py-4 backdrop-blur">
            <Button variant="outline" onClick={resetForm} disabled={saving}>
              Batal
            </Button>
            <Button onClick={() => void save()} disabled={saving || avatarBusy} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Akun"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(open) => { if (!open && !deleting) setConfirmDelete(null); }}
        title="Hapus Akun Pengguna"
        description={confirmDelete ? `Akun "${confirmDelete.displayName}" (${confirmDelete.username}) akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.` : ""}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
