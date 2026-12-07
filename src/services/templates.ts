import { getCollection, upsertDoc, removeDoc, db, collection, onSnapshot } from "@/lib/firebase/firestore";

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

export function subscribeTemplates(onChange: (items: SuratTemplate[]) => void, onError?: (err: unknown) => void) {
  if (!db) return () => {};
  return onSnapshot(collection(db, COLLECTION), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SuratTemplate, "id">) })) as SuratTemplate[];
    items.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    onChange(items);
  }, (err) => onError?.(err));
}
