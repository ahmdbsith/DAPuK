export interface SignBlock {
  kota: string;
  jabatan: string;
  nama: string;
  nip: string;
}

export interface PrintSettings {
  kop: {
    logoLeftUrl: string;
    logoRightUrl: string;
    showLogo: boolean;
    instansi1: string;
    instansi2: string;
    sub: string;
    alamat: string;
  };
  tandaTangan: {
    jabatan: string;
    nama: string;
    nip: string;
    kota: string;
  };
  footer: string;
}

export const KOP_BUILTIN_LOGOS = [
  { key: "ponorogo", label: "Logo Ponorogo", src: "/ponorogo.webp" },
] as const;

export function normalizeKopLogoValue(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const low = s.toLowerCase();
  if (low === "ponorogo") return "ponorogo";
  if (s === "/ponorogo.webp" || s === "/assets/ponorogo.webp") return "ponorogo";
  if (/^https?:\/\//i.test(s) || s.startsWith("/")) return s;
  return "";
}

export function resolveKopLogoSrc(v: unknown): string {
  const n = normalizeKopLogoValue(v);
  if (!n) return "";
  const b = KOP_BUILTIN_LOGOS.find((x) => x.key === n);
  return b ? b.src : n;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  kop: {
    logoLeftUrl: "ponorogo",
    logoRightUrl: "",
    showLogo: true,
    instansi1: "PEMERINTAH KABUPATEN PONOROGO",
    instansi2: "KECAMATAN SAMPUNG",
    sub: "DAPuK — Dashboard Pantau Kinerja",
    alamat: "",
  },
  tandaTangan: {
    jabatan: "Camat Sampung",
    nama: "",
    nip: "",
    kota: "Sampung",
  },
  footer: "Dicetak dari sistem DAPuK Kecamatan Sampung",
};

export function mergePrintSettings(raw: unknown): PrintSettings {
  const d = DEFAULT_PRINT_SETTINGS;
  const r = (raw && typeof raw === "object" ? raw : {}) as any;
  return {
    kop: {
      logoLeftUrl: normalizeKopLogoValue(r.kop?.logoLeftUrl ?? d.kop.logoLeftUrl),
      logoRightUrl: normalizeKopLogoValue(r.kop?.logoRightUrl ?? d.kop.logoRightUrl),
      showLogo: r.kop?.showLogo !== false,
      instansi1: String(r.kop?.instansi1 ?? d.kop.instansi1),
      instansi2: String(r.kop?.instansi2 ?? d.kop.instansi2),
      sub: String(r.kop?.sub ?? d.kop.sub),
      alamat: String(r.kop?.alamat ?? d.kop.alamat),
    },
    tandaTangan: {
      jabatan: String(r.tandaTangan?.jabatan ?? d.tandaTangan.jabatan),
      nama: String(r.tandaTangan?.nama ?? d.tandaTangan.nama),
      nip: String(r.tandaTangan?.nip ?? d.tandaTangan.nip),
      kota: String(r.tandaTangan?.kota ?? d.tandaTangan.kota),
    },
    footer: String(r.footer ?? d.footer),
  };
}
