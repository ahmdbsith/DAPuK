import { UserCircle2, Shield, Building2, BadgeCheck, Mail, KeyRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/constants";

function Row({ label, value, icon: Icon }: { label: string; value: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-background p-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-0.5 break-words text-sm font-medium text-foreground">{value || "-"}</p>
      </div>
    </div>
  );
}

export function ProfilPage() {
  const { profile } = useAuth();
  if (!profile) return null;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Akun</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Profil Saya</h1>
        <p className="mt-1 text-sm text-muted-foreground">Informasi akun pengguna DAPuK Kecamatan Sampung.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-1">
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.displayName} className="h-24 w-24 rounded-2xl object-cover ring-2 ring-border" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#0f2a4a] text-2xl font-black text-white">
                  {(profile.displayName || "U").charAt(0)}
                </div>
              )}
              <h2 className="mt-4 text-lg font-bold text-foreground">{profile.displayName}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{profile.jabatan}</p>
              <span className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {ROLE_LABELS[profile.role]}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Detail Akun</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Row label="Nama" value={profile.displayName} icon={UserCircle2} />
            <Row label="Username" value={profile.username} icon={KeyRound} />
            <Row label="Email Sistem" value={profile.email || `${profile.username}@dapuk.sampung`} icon={Mail} />
            <Row label="NIP" value={profile.nip || "-"} icon={BadgeCheck} />
            <Row label="Jabatan" value={profile.jabatan || "-"} icon={Shield} />
            <Row label="Unit Kerja" value={profile.unitKerja || "Kecamatan Sampung"} icon={Building2} />
          </CardContent>
        </Card>
      </div>

      <Card className="border-amber-200 bg-amber-50/40">
        <CardContent className="p-4 text-sm text-amber-900">
          <p className="font-semibold">Keamanan Akun</p>
          <p className="mt-1 text-amber-800">Untuk perubahan password/role/data akun, hubungi Admin. Pastikan Anda logout setelah selesai menggunakan perangkat bersama.</p>
        </CardContent>
      </Card>
    </div>
  );
}
