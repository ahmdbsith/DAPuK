import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseApp, isFirebaseConfigured } from "./config";

export const storage = isFirebaseConfigured && firebaseApp ? getStorage(firebaseApp) : null;

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function assertUploadFile(file: File, allowedTypes: Set<string>, label: string) {
  if (file.size <= 0) throw new Error(`${label} kosong atau tidak terbaca.`);
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`Ukuran ${label} melebihi batas ${formatFileSize(MAX_UPLOAD_BYTES)} (ukuran file: ${formatFileSize(file.size)}).`);
  }
  if (!allowedTypes.has(file.type)) throw new Error(`Tipe ${label} tidak didukung (${file.type || "tidak diketahui"}).`);
}

export async function uploadEvidenceFile(disposisiId: string, file: File): Promise<{ url: string; path: string }> {
  if (!storage) throw new Error("Firebase Storage belum dikonfigurasi.");
  const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
  assertUploadFile(file, allowedTypes, "bukti pelaporan");
  const safeId = disposisiId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "unknown";
  const safeName = file.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "bukti-pelaporan";
  const path = `dapuk/bukti/${safeId}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, {
    contentType: file.type || "application/octet-stream",
    cacheControl: "private, max-age=0, no-cache",
    customMetadata: {
      source: "dapuk",
      disposisiId: safeId,
      originalName: safeName,
    },
  });
  const url = await getDownloadURL(storageRef);
  return { url, path };
}

export async function uploadSuratDasarFile(disposisiId: string, file: File): Promise<{ url: string; path: string }> {
  if (!storage) throw new Error("Firebase Storage belum dikonfigurasi.");
  const allowedTypes = new Set(["application/pdf"]);
  assertUploadFile(file, allowedTypes, "surat dasar disposisi");
  const safeId = disposisiId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "unknown";
  const safeName = file.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "surat-dasar.pdf";
  const path = `dapuk/surat-dasar/${safeId}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, {
    contentType: "application/pdf",
    cacheControl: "private, max-age=0, no-cache",
    customMetadata: {
      source: "dapuk",
      disposisiId: safeId,
      originalName: safeName,
      kind: "surat-dasar",
    },
  });
  const url = await getDownloadURL(storageRef);
  return { url, path };
}
