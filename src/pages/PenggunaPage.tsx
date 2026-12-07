import { useEffect, useRef, useState } from "react";
import { ShieldCheck, UserCog, UserRound, BadgeCheck, Plus, Pencil, UserX, UserCheck, Camera, Trash2, ImagePlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDapuk } from "@/context/DapukContext";
import { deleteManagedUser } from "@/services/userAdminApi";
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from "@/constants";
import type { UserRole, UserProfile } from "@/types";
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

const roleIcon: Record<UserRole, any> = { PIMPINAN: ShieldCheck, ADMIN: UserCog, PIC: UserRound };
const roleTone: Record<UserRole, string> = {
  PIMPINAN: "bg-amber-100 text-amber-700 border-amber-200",
  ADMIN: "bg-sky-100 text-sky-700 border-sky-200",
  PIC: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const emptyForm = { id: "", nama: "", nip: "", jabatan: "", unitKerja: "Kecamatan Sampung", role: "PIC" as UserRole, username: "", password: "", isActive: true, avatar: "" };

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
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (role === "PIC") return <Navigate to="/dashboard" replace />;
  const canManage = role === "ADMIN";
  const groups: UserRole[] = ["PIMPINAN", "ADMIN", "PIC"];

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(false);
    setShowForm(false);
    setAvatarPreview(null);
  };

  const startAdd = () => {
    setForm(emptyForm);
    setEditing(false);
    setAvatarPreview(null);
    setShowForm(true);
  };

  const startEdit = (u: UserProfile) => {
    setForm({ id: u.id, nama: u.displayName, nip: u.nip || "", jabatan: u.jabatan || "", unitKerja: u.unitKerja || "Kecamatan Sampung", role: u.role, username: u.username, password: "", isActive: u.isActive, avatar: u.avatar || "" });
    setAvatarPreview(u.avatar || null);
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
    if (!editing && (!form.password || form.password.length < 4)) {
      toast({ title: "Password belum valid", description: "Password minimal 4 karakter untuk akun baru.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res = await upsertUser({
        ...form,
        email: form.username.includes("@") ? form.username : `${form.username}@sampung.ponorogo.go.id`,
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Manajemen Pengguna</h1>
          <p className="mt-1 text-sm text-muted-foreground">Daftar akun dan hak akses pengguna DAPuK Kecamatan Sampung.</p>
        </div>
        {canManage && <Button onClick={startAdd} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]"><Plus className="mr-2 h-4 w-4" /> Tambah Pengguna</Button>}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((r) => {
          const Icon = roleIcon[r];
          const count = users.filter((u) => u.role === r).length;
          return (
            <Card key={r} className="border-border/60">
              <CardContent className="flex items-center gap-4 p-4">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${roleTone[r]}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{ROLE_LABELS[r]}</p>
                  <p className="text-xs text-muted-foreground">{count} akun • {ROLE_DESCRIPTIONS[r]}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Daftar Akun</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground dark:bg-muted/30">
                <th className="px-4 py-3">Nama / NIP</th>
                <th className="px-4 py-3">Jabatan / Unit</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Beban Disposisi</th>
                <th className="px-4 py-3">Status</th>
                {canManage && <th className="px-4 py-3">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const total = u.role === "PIC" ? disposisi.filter((d) => d.picId === u.id).length : null;
                const active = u.role === "PIC" ? disposisi.filter((d) => d.picId === u.id && ["BELUM_DIBACA","DIBACA","PROSES","BELUM_SELESAI"].includes(d.status)).length : null;
                return (
                  <tr key={u.id} className="border-b border-border/40 align-top">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {u.avatar ? (
                          <img src={u.avatar} alt={u.displayName} className="h-9 w-9 rounded-lg object-cover ring-1 ring-border" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">{(u.displayName || "U").charAt(0)}</div>
                        )}
                        <div>
                          <p className="font-semibold text-foreground">{u.displayName}</p>
                          <p className="text-xs text-muted-foreground">NIP. {u.nip || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-foreground">{u.jabatan}</p>
                      <p className="text-xs text-muted-foreground">{u.unitKerja}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${roleTone[u.role]}`}>{ROLE_LABELS[u.role]}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{u.username}</td>
                    <td className="px-4 py-3 text-xs">
                      {total !== null ? <span><span className="font-semibold text-foreground">{total}</span> total • <span className="font-semibold text-amber-700">{active}</span> aktif</span> : <span className="text-muted-foreground">-</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${u.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                        <BadgeCheck className="h-3 w-3" /> {u.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => startEdit(u)} title="Ubah"><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="outline" disabled={busyUserId === u.id || u.id === profile?.uid} onClick={async () => { setBusyUserId(u.id); const result = await toggleUserActive(u.id); setBusyUserId(null); if (!result.ok) toast({ title: "Gagal mengubah status", description: result.error, variant: "destructive" }); }} title={u.id === profile?.uid ? "Akun sendiri tidak dapat dinonaktifkan" : (u.isActive ? "Nonaktifkan" : "Aktifkan")}>
                            {u.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                          </Button>
                          <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" disabled={u.id === profile?.uid} onClick={() => setConfirmDelete(u)} title={u.id === profile?.uid ? "Akun sendiri tidak dapat dihapus" : "Hapus akun"}>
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
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={showForm} onOpenChange={(v) => { if (!v) resetForm(); }}>
        <DialogContent className="z-[100] max-h-[92vh] max-w-2xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah Pengguna" : "Tambah Pengguna Baru"}</DialogTitle>
            <DialogDescription>{editing ? "Perbarui data akun pengguna DAPuK." : "Buat akun pengguna baru untuk DAPuK."}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Avatar */}
            <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="relative shrink-0">
                {avatarPreview ? (
                  <img src={avatarPreview} alt={form.nama || "Avatar"} className="h-16 w-16 rounded-2xl object-cover ring-2 ring-border" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0f2a4a] text-xl font-black text-white">
                    {(form.nama || "U").charAt(0)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={avatarBusy || !editing}
                  className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-sm hover:bg-muted disabled:opacity-50"
                  aria-label="Ubah foto"
                  title={editing ? "Ubah foto" : "Simpan akun dulu untuk unggah foto"}
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarPick} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Foto Profil</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{editing ? "Unggah foto profil pengguna." : "Foto bisa ditambahkan setelah akun dibuat."}</p>
                <Button type="button" variant="ghost" size="sm" className="mt-2 h-7 gap-1.5 px-2 text-xs" onClick={() => fileRef.current?.click()} disabled={avatarBusy || !editing}>
                  <ImagePlus className="h-3.5 w-3.5" /> {avatarBusy ? "Mengunggah..." : "Pilih Foto"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-1 block text-xs font-semibold">Nama Lengkap</label><Input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="Nama lengkap" /></div>
              <div><label className="mb-1 block text-xs font-semibold">NIP</label><Input value={form.nip} onChange={(e) => setForm({ ...form, nip: e.target.value })} placeholder="NIP" /></div>
              <div><label className="mb-1 block text-xs font-semibold">Jabatan</label><Input value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} placeholder="Jabatan" /></div>
              <div><label className="mb-1 block text-xs font-semibold">Unit Kerja</label><Input value={form.unitKerja} onChange={(e) => setForm({ ...form, unitKerja: e.target.value })} placeholder="Unit kerja" /></div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Peran</label>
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
              </div>
              <div><label className="mb-1 block text-xs font-semibold">Username</label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="username" /></div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Password {editing ? <span className="font-normal text-muted-foreground">(kosongkan jika tidak diubah)</span> : ""}</label>
                <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? "Password baru (opsional)" : "Minimal 4 karakter"} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Status Akun</label>
                <Select
                  value={form.isActive ? "aktif" : "nonaktif"}
                  onChange={(value) => setForm({ ...form, isActive: value === "aktif" })}
                  options={[
                    { value: "aktif", label: "Aktif" },
                    { value: "nonaktif", label: "Nonaktif" },
                  ]}
                  aria-label="Status akun"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-border/60 pt-4">
              <Button variant="outline" onClick={resetForm} disabled={saving}>Batal</Button>
              <Button onClick={() => void save()} disabled={saving || avatarBusy} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">
                {saving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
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
