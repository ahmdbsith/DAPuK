/**
 * Utilitas Cloudinary sisi server.
 * Dipakai untuk membersihkan aset (mis. foto profil) saat akun diubah/dihapus.
 * Bersifat best-effort: kegagalan Cloudinary tidak boleh menggagalkan operasi utama.
 */

type ParsedAsset = { publicId: string; resourceType: "image" | "raw" | "video" };

const cloudName =
  process.env.CLOUDINARY_CLOUD_NAME ||
  process.env.VITE_CLOUDINARY_CLOUD_NAME ||
  "";
const apiKey = process.env.CLOUDINARY_API_KEY || "";
const apiSecret = process.env.CLOUDINARY_API_SECRET || "";

export function parseCloudinaryUrl(url?: string | null): ParsedAsset | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "res.cloudinary.com") return null;
    const parts = parsed.pathname.split("/").filter(Boolean);
    // Format: /{cloud}/{resourceType}/{deliveryType}/[transformasi/][v123/]{publicId}
    const resourceType = parts[1];
    if (resourceType !== "image" && resourceType !== "raw" && resourceType !== "video") return null;
    let rest = parts.slice(4);
    const versionIndex = rest.findIndex((segment) => /^v\d+$/.test(segment));
    if (versionIndex >= 0) rest = rest.slice(versionIndex + 1);
    if (rest.length === 0) return null;
    let publicId = rest.join("/");
    if (resourceType === "image") publicId = publicId.replace(/\.[^.]+$/, "");
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

export async function deleteCloudinaryAsset(url?: string | null): Promise<boolean> {
  if (!cloudName || !apiKey || !apiSecret) return false;
  const asset = parseCloudinaryUrl(url);
  if (!asset) return false;
  try {
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${asset.resourceType}/upload?public_ids[]=${encodeURIComponent(asset.publicId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(endpoint, {
        method: "DELETE",
        headers: { Authorization: `Basic ${auth}` },
        signal: controller.signal,
      });
      return response.ok;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}
