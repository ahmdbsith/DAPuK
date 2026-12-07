import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseApp, isFirebaseConfigured } from "./config";

export const storage = isFirebaseConfigured && firebaseApp ? getStorage(firebaseApp) : null;

export async function uploadEvidenceFile(disposisiId: string, file: File): Promise<{ url: string; path: string }> {
  if (!storage) throw new Error("Firebase Storage belum dikonfigurasi.");
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) throw new Error("Ukuran file tidak valid.");
  const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
  if (!allowedTypes.has(file.type)) throw new Error("Tipe file tidak didukung.");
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
