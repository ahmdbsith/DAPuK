const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateImageFile(file: File) {
  if (!ALLOWED_TYPES.has(file.type)) throw new Error("Foto harus JPG, PNG, atau WebP.");
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Ukuran foto maksimal 10 MB.");
}
