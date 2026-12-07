import { useState } from "react";
import { ShieldCheck, UserCog, UserRound, BadgeCheck, Plus, Pencil, UserX, UserCheck } from "lucide-react";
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

const roleIcon: Record<UserRole, any> = { PIMPINAN: ShieldCheck, ADMIN: UserCog, PIC: UserRound };
const roleTone: Record<UserRole, string> = {
  PIMPINAN: "bg-amber-100 text-amber-700 border-amber-200",
  ADMIN: "bg-sky-100 text-sky-700 border-sky-200",
  PIC: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const emptyForm = { id: "", nama: "", nip: "", jabatan: "", unitKerja: "Kecamatan Sampung", role: "PIC" as UserRole, username: "", password: "pic123", isActive: true };

export function PenggunaPage() {
  const { profile } = useAuth();
  const { users, disposisi, upsertUser, toggleUserActive } = useDapuk();
  const role = profile?.role ?? "PIC";
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);

  if (role === "PIC") return <Navigate to="/dashboard" replace />;
  const canManage = role === "ADMIN";

  const groups: UserRole[] = ["PIMPINAN", "ADMIN", "PIC"];

  const startAdd = () => { setForm(emptyForm); setEditing(false); setShowForm(true); };
  const startEdit = (u: UserProfile) => {
    setForm({ id: u.id, nama: u.displayName, nip: u.nip, jabatan: u.jabatan, unitKerja: u.unitKerja, role: u.role, username: u.username, password: u.password ?? "", isActive: u.isActive });
    setEditing(true); setShowForm(true);
  };

  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserProfile | null>(null);

  const save = async () => {
    const res = await upsertUser({ ...form, email: form.username.includes("@") ? form.username : `${form.username}@sampung.ponorogo.go.id`, id: editing ? form.id : undefined });
    if (!res.ok) { toast({ title: "Gagal menyimpan", description: res.error, variant: "destructive" }); return; }
    toast({ title: editing ? "Pengguna diperbarui" : "Pengguna ditambahkan", description: "Data akun berhasil disimpan.", variant: "success" });
    setShowForm(false); setForm(emptyForm); setEditing(false);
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

      {showForm && canManage && (
        <Card className="border-sky-200 bg-sky-50/20">
          <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">{editing ? "Ubah Pengguna" : "Tambah Pengguna Baru"}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="mb-1 block text-xs font-semibold">Nama Lengkap</label><Input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></div>
            <div><label className="mb-1 block text-xs font-semibold">NIP</label><Input value={form.nip} onChange={(e) => setForm({ ...form, nip: e.target.value })} /></div>
            <div><label className="mb-1 block text-xs font-semibold">Jabatan</label><Input value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} /></div>
            <div><label className="mb-1 block text-xs font-semibold">Unit Kerja</label><Input value={form.unitKerja} onChange={(e) => setForm({ ...form, unitKerja: e.target.value })} /></div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Peran</label>
              <Select
                value={form.role}
                onChange={(value) => setForm({ ...form, role: value as UserRole })}
                options={[
                  { value: "PIMPINAN", label: "Pimpinan" },
                  { value: "ADMIN", label: "Admin" },
                  { value: "PIC", label: "PIC" },
                ]}
                aria-label="Peran pengguna"
              />
            </div>
            <div><label className="mb-1 block text-xs font-semibold">Username</label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
            <div><label className="mb-1 block text-xs font-semibold">Password</label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 4 karakter" /></div>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
              <Button onClick={() => void save()} className="bg-[#0f2a4a] text-white hover:bg-[#163a63]">Simpan</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Batal</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Daftar Akun</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
                      <p className="font-semibold text-foreground">{u.displayName}</p>
                      <p className="text-xs text-muted-foreground">NIP. {u.nip || "-"}</p>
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
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        <BadgeCheck className="h-3 w-3" /> {u.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => startEdit(u)} title="Ubah"><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="outline" disabled={busyUserId === u.id || deletingUserId === u.id} onClick={async () => { setBusyUserId(u.id); const result = await toggleUserActive(u.id); setBusyUserId(null); if (!result.ok) toast({ title: "Gagal mengubah status", description: result.error, variant: "destructive" }); }} title={u.isActive ? "Nonaktifkan" : "Aktifkan"}>
                            {u.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                          </Button>
                          <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" disabled={deletingUserId === u.id} onClick={() => setConfirmDelete(u)} title="Hapus akun">
                            <UserX className="h-3.5 w-3.5" />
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

    </div>
  );
}
