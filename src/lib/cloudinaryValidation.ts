const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const EVIDENCE_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);
const EVIDENCE_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"]);

const PDF_TYPES = new Set(["application/pdf", "application/octet-stream"]);
const PDF_EXTENSIONS = new Set([".pdf"]);

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extensionOf(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function assertFile(
  file: File,
  options: {
    label: string;
    allowedTypes: Set<string>;
    allowedExtensions: Set<string>;
    maxBytes: number;
    formatHint: string;
  },
) {
  if (!file || file.size <= 0) {
    throw new Error(`${options.label} kosong atau tidak terbaca.`);
  }
  if (file.size > options.maxBytes) {
    throw new Error(
      `Ukuran ${options.label} melebihi batas ${formatFileSize(options.maxBytes)} (ukuran file: ${formatFileSize(file.size)}).`,
    );
  }
  const extension = extensionOf(file.name);
  const extensionAllowed = options.allowedExtensions.has(extension);
  const typeAllowed = !file.type || options.allowedTypes.has(file.type);
  if (!extensionAllowed || !typeAllowed) {
    throw new Error(`Format ${options.label} tidak didukung. Gunakan ${options.formatHint}.`);
  }
}

export function validateImageFile(file: File) {
  assertFile(file, {
    label: "foto",
    allowedTypes: IMAGE_TYPES,
    allowedExtensions: IMAGE_EXTENSIONS,
    maxBytes: MAX_IMAGE_BYTES,
    formatHint: "JPG, PNG, atau WebP",
  });
}

export function validateEvidenceFile(file: File) {
  assertFile(file, {
    label: "bukti pelaporan",
    allowedTypes: EVIDENCE_TYPES,
    allowedExtensions: EVIDENCE_EXTENSIONS,
    maxBytes: MAX_DOCUMENT_BYTES,
    formatHint: "PDF, JPG, PNG, DOC, atau DOCX",
  });
}

export function validateSuratDasarFile(file: File) {
  assertFile(file, {
    label: "surat dasar disposisi",
    allowedTypes: PDF_TYPES,
    allowedExtensions: PDF_EXTENSIONS,
    maxBytes: MAX_DOCUMENT_BYTES,
    formatHint: "PDF",
  });
}
