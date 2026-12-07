export function toLocalInput(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function sanitizeUploadName(name: string): string {
  const normalized = name.normalize("NFKC").replace(/[\\/\0<>:"|?*\u0000-\u001F]/g, "_").trim();
  return normalized.slice(-120) || "bukti-pelaporan";
}

export async function validateFileSignature(file: File, extension: string): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (extension === ".doc") return header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0;
  if (extension === ".docx") return header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  if (extension === ".pdf") return header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46;
  if ([".jpg", ".jpeg"].includes(extension)) return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  if (extension === ".png") return header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
  return false;
}

export function readAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    // Batasi file lokal agar penyimpanan browser tetap ringan; file besar menggunakan Firebase Storage.
    if (file.size > 1.5 * 1024 * 1024) { resolve(undefined); return; }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.onabort = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}
