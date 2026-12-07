import { getCollection, upsertDoc, removeDoc } from "@/lib/firebase/firestore";

export interface SuratTemplate {
  id: string;
  nama: string;
  jenis: "SURAT_KELUAR" | "DISPOSISI" | "LAPORAN";
  deskripsi?: string;
  konten: string;
  aktif: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

const COLLECTION = "dapuk_templates";

export async function fetchTemplates(): Promise<SuratTemplate[]> {
  return getCollection<SuratTemplate>(COLLECTION);
}

export async function saveTemplate(template: SuratTemplate): Promise<void> {
  await upsertDoc(COLLECTION, template.id, template as unknown as Record<string, unknown>);
}

export async function deleteTemplate(id: string): Promise<void> {
  await removeDoc(COLLECTION, id);
}
