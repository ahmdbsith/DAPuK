import type { UserProfile, UserRole } from "@/types";

const ROLE_RANK: Record<UserRole, number> = {
  PIMPINAN: 0,
  ADMIN: 1,
  PIC: 2,
};

function normalize(text?: string): string {
  return (text ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function includesAny(text: string, needles: string[]): boolean {
  return needles.some((n) => text.includes(n));
}

export function getUserHierarchyRank(user: Pick<UserProfile, "role" | "jabatan" | "displayName" | "nama">): number {
  const jabatan = normalize(user.jabatan);
  const name = normalize(user.displayName || user.nama);

  if (user.role === "PIMPINAN") {
    if (includesAny(jabatan, ["camat"])) return 0;
    if (includesAny(jabatan, ["sekretaris kecamatan", "sekcam"])) return 1;
    return 9;
  }

  if (user.role === "ADMIN") {
    const isKasubagUmum = includesAny(jabatan, ["kasubag umum", "kasubag up", "kepala sub bagian umum", "kepala subbagian umum"]);
    const isStafKasubagUmum = includesAny(jabatan, ["staf kasubag umum", "staf kasubag up", "staf sub bagian umum", "staf subbagian umum"]);
    if (isKasubagUmum && !jabatan.startsWith("staf")) return 10;
    if (isStafKasubagUmum || (isKasubagUmum && jabatan.startsWith("staf"))) return 11;
    // fallback umum: kasubag dulu, staf setelahnya
    if (jabatan.startsWith("kasubag") || jabatan.startsWith("kepala sub")) return 12;
    if (jabatan.startsWith("staf")) return 13;
    return 19;
  }

  // PIC
  const isKasi = includesAny(jabatan, ["kasi ", "kepala seksi"]) || jabatan.startsWith("kasi");
  const isKasubag = includesAny(jabatan, ["kasubag", "kepala sub bagian", "kepala subbagian"]);
  const isStaf = jabatan.startsWith("staf") || includesAny(jabatan, ["staf "]);

  if (isKasi) return 20;
  if (isKasubag) return 21;
  if (isStaf) return 30;
  return 29;
}

export function compareUsersByHierarchy(a: UserProfile, b: UserProfile): number {
  const roleDiff = ROLE_RANK[a.role] - ROLE_RANK[b.role];
  if (roleDiff !== 0) return roleDiff;
  const rankDiff = getUserHierarchyRank(a) - getUserHierarchyRank(b);
  if (rankDiff !== 0) return rankDiff;
  const jabatanDiff = normalize(a.jabatan).localeCompare(normalize(b.jabatan), "id");
  if (jabatanDiff !== 0) return jabatanDiff;
  return normalize(a.displayName || a.nama).localeCompare(normalize(b.displayName || b.nama), "id");
}

export function sortUsersByHierarchy<T extends UserProfile>(users: T[]): T[] {
  return [...users].sort(compareUsersByHierarchy);
}
