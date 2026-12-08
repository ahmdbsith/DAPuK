import {
  validateEvidenceFile,
  validateImageFile,
  validateSuratDasarFile,
} from "@/lib/cloudinaryValidation";

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export const isCloudinaryConfigured = Boolean(cloudName && uploadPreset);

export interface CloudinaryUploadResult {
  url: string;
  path: string;
  secure_url: string;
  public_id: string;
  bytes: number;
  format?: string;
  resource_type?: string;
}

interface CloudinaryApiResponse {
  secure_url?: string;
  public_id?: string;
  bytes?: number;
  format?: string;
  resource_type?: string;
  error?: { message?: string };
}

function sanitizeSegment(value: string, fallback: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || fallback;
}

function buildPublicId(fileName: string) {
  const baseName = fileName
    .normalize("NFKC")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(-80) || "file";
  const unique =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${Date.now()}-${unique}-${baseName}`;
}

async function uploadToCloudinary(file: File, folder: string): Promise<CloudinaryUploadResult> {
  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary belum dikonfigurasi. Hubungi Administrator.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", uploadPreset);
  body.append("folder", folder);
  body.append("public_id", buildPublicId(file.name));

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: "POST",
    body,
  });
  const result = (await response.json().catch(() => ({}))) as CloudinaryApiResponse;

  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error(result.error?.message || `Upload ke Cloudinary gagal (${response.status}).`);
  }

  return {
    url: result.secure_url,
    path: result.public_id,
    secure_url: result.secure_url,
    public_id: result.public_id,
    bytes: result.bytes ?? file.size,
    format: result.format,
    resource_type: result.resource_type,
  };
}

export async function uploadPhotoToCloudinary(file: File, folder = "dapuk/avatars") {
  validateImageFile(file);
  return uploadToCloudinary(file, folder);
}

export async function uploadEvidenceToCloudinary(disposisiId: string, file: File) {
  validateEvidenceFile(file);
  return uploadToCloudinary(file, `dapuk/bukti/${sanitizeSegment(disposisiId, "unknown")}`);
}

export async function uploadSuratDasarToCloudinary(disposisiId: string, file: File) {
  validateSuratDasarFile(file);
  return uploadToCloudinary(file, `dapuk/surat-dasar/${sanitizeSegment(disposisiId, "unknown")}`);
}
