import { validateImageFile } from "@/lib/cloudinaryValidation";

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export const isCloudinaryConfigured = Boolean(cloudName && uploadPreset);

export async function uploadPhotoToCloudinary(file: File, folder = "dapuk/bukti") {
  validateImageFile(file);
  if (!cloudName || !uploadPreset) throw new Error("Cloudinary belum dikonfigurasi.");
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", uploadPreset);
  body.append("folder", folder);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, { method: "POST", body });
  if (!response.ok) throw new Error("Upload foto ke Cloudinary gagal.");
  const result = await response.json() as { secure_url?: string; public_id?: string; bytes?: number; format?: string };
  if (!result.secure_url || !result.public_id) throw new Error("Respons Cloudinary tidak valid.");
  return result;
}
