import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Disposisi, DisposisiStatus, UserProfile, ActivityLog, DashboardStats } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { canUseFirebase, saveDisposisi, createActivity as createActivityRemote, subscribeDisposisi, subscribeUsers, subscribeActivities } from "@/services/dapukApi";
import { uploadEvidenceFile } from "@/lib/firebase/storage";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isCloudinaryConfigured, uploadPhotoToCloudinary } from "@/lib/cloudinary";
import { createManagedUser, updateManagedUser, setManagedUserActive, type ManagedUserInput } from "@/services/userAdminApi";
import { createNotification } from "@/services/notifications";

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

/** Apply automatic overdue rule: active statuses past deadline become BELUM_SELESAI */
export function applyAutoStatus(d: Disposisi): Disposisi {
  const pastDeadline = new Date(d.tenggatWaktu).getTime() < Date.now();
  if (pastDeadline && (d.status === "BELUM_DIBACA" || d.status === "DIBACA" || d.status === "PROSES")) {
    return { ...d, status: "BELUM_SELESAI", updatedAt: nowIso() };
  }
  return d;
}

export function computeStats(list: Disposisi[]): DashboardStats {
  const total = list.length;
  const tepatWaktu = list.filter((d) => d.status === "SELESAI_TEPAT").length;
  const selesaiTerlambat = list.filter((d) => d.status === "SELESAI_TERLAMBAT").length;
  const belumSelesai = list.filter((d) => d.status === "BELUM_SELESAI").length;
  const tertindakLanjuti = tepatWaktu + selesaiTerlambat;
  const tidakTertindakLanjuti = list.filter((d) =>
    ["BELUM_DIBACA", "DIBACA", "PROSES", "BELUM_SELESAI"].includes(d.status),
  ).length;
  const melebihiWaktu = selesaiTerlambat + belumSelesai;
  return { total, tertindakLanjuti, tidakTertindakLanjuti, tepatWaktu, melebihiWaktu };
}

export interface CreateDisposisiInput {
  nomorSurat: string;
  tanggalSurat: string;
  asalSurat: string;
  perihal: string;
  isiDisposisi: string;
  sifat: Disposisi["sifat"];
  // admin fields (optional at creation by pimpinan)
  picId?: string;
  arahanTeknis?: string;
  tenggatWaktu?: string;
}

export interface VerifyDisposisiInput {
  picId: string;
  arahanTeknis: string;
  tenggatWaktu: string;
  catatanAdmin?: string;
}

export interface UpsertUserInput {
  id?: string;
  nama: string;
  nip: string;
  jabatan: string;
  unitKerja: string;
  role: UserProfile["role"];
  username: string;
  password?: string;
  email?: string;
  isActive: boolean;
}

interface DapukContextValue {
  currentUser: UserProfile;
  users: UserProfile[];
  // data
  disposisi: Disposisi[];
  activities: ActivityLog[];
  getDisposisiById: (id: string) => Disposisi | undefined;
  // scoped views
  visibleDisposisi: Disposisi[];
  statsForCurrentUser: DashboardStats;
  overallStats: DashboardStats;
  unreadCountForCurrentUser: number;
  // actions
  createDisposisi: (input: CreateDisposisiInput) => Disposisi | Promise<Disposisi>;
  updateDisposisi: (id: string, input: Partial<CreateDisposisiInput>) => void | Promise<void>;
  verifyAndAssign: (id: string, input: VerifyDisposisiInput) => void;
  markAsRead: (id: string) => void | Promise<void>;
  startProcess: (id: string) => void | Promise<void>;
  updateProgress: (id: string, progress: number, kendala: string) => void | Promise<void>;
  uploadBuktiAndComplete: (id: string, file: { name: string; type: string; size: number; dataUrl?: string; fileObj?: File }) => Promise<{ ok: boolean; error?: string }>;
  verifyReport: (id: string, approved: boolean, note?: string) => void | Promise<void>;
  addIntervention: (id: string, note: string) => void | Promise<void>;
  addActivity: (entry: Omit<ActivityLog, "id" | "timestamp">) => void;
  upsertUser: (input: UpsertUserInput) => Promise<{ ok: boolean; error?: string }>;
  toggleUserActive: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

const DapukContext = createContext<DapukContextValue | null>(null);

export function DapukProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const [disposisi, setDisposisi] = useState<Disposisi[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  const currentUser = useMemo(() => {
    const id = auth.profile?.id;
    const found = users.find((u) => u.id === id);
    if (found) return found;
    if (auth.profile) {
      return {
        id: auth.profile.id,
        uid: auth.profile.uid,
        nama: auth.profile.nama || auth.profile.displayName || "Pengguna",
        displayName: auth.profile.displayName || auth.profile.nama || "Pengguna",
        nip: auth.profile.nip || "-",
        jabatan: auth.profile.jabatan || "-",
        unitKerja: auth.profile.unitKerja || "Kecamatan Sampung",
        role: auth.profile.role || "PIC",
        username: auth.profile.username || "pengguna",
        isActive: true,
      } as UserProfile;
    }
    return {
      id: "", nama: "Memuat...", displayName: "Memuat...", nip: "-", jabatan: "-", unitKerja: "Kecamatan Sampung",
      role: "PIC", username: "", isActive: true,
    } as UserProfile;
  }, [users, auth.profile]);


  // Firestore is the production source of truth; writes are performed by explicit actions.
  // Firestore is the production source of truth; explicit mutations await remote writes.



  // periodic auto-status tick (every 30s) to flip overdue items
  useEffect(() => {
    const tick = () => {
      setDisposisi((prev) => {
        let changed = false;
        const next = prev.map((d) => {
          const n = applyAutoStatus(d);
          if (n !== d) changed = true;
          return n;
        });
        return changed ? next : prev;
      });
    };
    tick();
    const t = window.setInterval(tick, 30_000);
    return () => window.clearInterval(t);
  }, []);

  // Realtime sync (Firestore) - hemat baca: satu listener per koleksi, tanpa fetch duplikat.
  useEffect(() => {
    if (!canUseFirebase()) return;

    const onErr = (error: unknown) => {
      window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: error instanceof Error ? error.message : "Gagal memuat data Firestore." } }));
    };

    const unsubDisposisi = subscribeDisposisi((items) => {
      setDisposisi(Array.isArray(items) ? (items as Disposisi[]) : []);
    }, onErr);

    const unsubUsers = subscribeUsers((items) => {
      setUsers(Array.isArray(items) ? (items as UserProfile[]) : []);
    }, onErr);

    const unsubActivities = subscribeActivities((items) => {
      // sudah di-limit & diurutkan terbaru di service
      setActivities(Array.isArray(items) ? (items as ActivityLog[]) : []);
    }, onErr);

    return () => {
      try { unsubDisposisi(); } catch { /* noop */ }
      try { unsubUsers(); } catch { /* noop */ }
      try { unsubActivities(); } catch { /* noop */ }
    };
  }, []);

  const normalized = useMemo(() => disposisi.map(applyAutoStatus), [disposisi]);

  const getDisposisiById = useCallback((id: string) => normalized.find((d) => d.id === id), [normalized]);

  const visibleDisposisi = useMemo(() => {
    if (currentUser.role === "PIC") {
      return normalized.filter((d) => d.picId === currentUser.id);
    }
    // Pimpinan & Admin see all
    return normalized;
  }, [normalized, currentUser]);

  const statsForCurrentUser = useMemo(() => {
    if (currentUser.role === "PIC") {
      return computeStats(normalized.filter((d) => d.picId === currentUser.id));
    }
    return computeStats(normalized);
  }, [normalized, currentUser]);

  const overallStats = useMemo(() => computeStats(normalized), [normalized]);

  const unreadCountForCurrentUser = useMemo(() => {
    if (currentUser.role === "PIC") {
      return normalized.filter((d) => d.picId === currentUser.id && d.status === "BELUM_DIBACA").length;
    }
    // for admin/pimpinan show count of BELUM_DIBACA (unopened by PIC) as indicator
    return normalized.filter((d) => d.status === "BELUM_DIBACA").length;
  }, [normalized, currentUser]);

  const pushActivity = useCallback((entry: Omit<ActivityLog, "id" | "timestamp">) => {
    const full: ActivityLog = { ...entry, id: uid("act"), timestamp: nowIso() };
    setActivities((prev) => [full, ...prev].slice(0, 200));
    if (canUseFirebase()) {
      createActivityRemote(full).catch((error) => {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: error instanceof Error ? error.message : "Audit gagal disimpan." } }));
      });
    }
  }, []);

  const addActivity = pushActivity;

  const verifyReport = useCallback(async (id: string, approved: boolean, note = "") => {
    if (currentUser.role !== "ADMIN" && currentUser.role !== "PIMPINAN") return;
    const target = disposisi.find((item) => item.id === id);
    if (!target?.buktiPelaporan) return;
    const timestamp = nowIso();
    const next = { ...target, catatanAdmin: note || target.catatanAdmin, catatanPimpinan: currentUser.role === "PIMPINAN" ? note || target.catatanPimpinan : target.catatanPimpinan, status: approved ? target.status : "PROSES" as const, progress: approved ? target.progress : Math.min(target.progress, 99), laporanDiverifikasiAt: approved ? timestamp : undefined, laporanDiverifikasiOleh: approved ? currentUser.displayName : undefined, perluRevisi: !approved, updatedAt: timestamp };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Verifikasi laporan gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((item) => item.id !== id ? item : {
      ...item,
      catatanAdmin: note || item.catatanAdmin,
      catatanPimpinan: currentUser.role === "PIMPINAN" ? note || item.catatanPimpinan : item.catatanPimpinan,
      status: approved ? item.status : "PROSES",
      progress: approved ? item.progress : Math.min(item.progress, 99),
      laporanDiverifikasiAt: approved ? timestamp : undefined,
      laporanDiverifikasiOleh: approved ? currentUser.displayName : undefined,
      perluRevisi: !approved,
      updatedAt: timestamp,
    }));
    pushActivity({ disposisiId: id, userId: currentUser.id, userName: currentUser.displayName, userRole: currentUser.role,
      action: approved ? "VERIFY_REPORT" : "REVISION_REPORT",
      description: `${approved ? "Memverifikasi" : "Mengembalikan untuk revisi"} laporan: ${target.perihal}${note ? ` — ${note}` : ""}` });
  }, [currentUser, disposisi, pushActivity]);

  const addIntervention = useCallback(async (id: string, note: string) => {
    const cleanNote = note.trim();
    if (currentUser.role !== "PIMPINAN" || !cleanNote) return;
    const target = disposisi.find((item) => item.id === id);
    if (!target) return;
    const next = { ...target, catatanPimpinan: cleanNote, updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Intervensi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((item) => item.id === id ? next : item));
    pushActivity({ disposisiId: id, userId: currentUser.id, userName: currentUser.displayName, userRole: currentUser.role,
      action: "INTERVENTION", description: `Intervensi Pimpinan pada ${target.perihal}: ${cleanNote}` });
  }, [currentUser, disposisi, pushActivity]);

  const createDisposisi = useCallback(async (input: CreateDisposisiInput): Promise<Disposisi> => {
    if (currentUser.role !== "ADMIN" && currentUser.role !== "PIMPINAN") {
      throw new Error("Akun PIC tidak memiliki kewenangan membuat disposisi.");
    }
    const seq = (disposisi.length + 1).toString().padStart(3, "0");
    const pic = users.find((u) => u.id === input.picId);
    const hasAssignment = !!(pic && input.tenggatWaktu);
    const d: Disposisi = {
      id: uid("dsp"),
      nomorAgenda: `${seq}/DSP/SMP/${new Date().getFullYear()}`,
      nomorSurat: input.nomorSurat,
      tanggalSurat: input.tanggalSurat,
      tanggalDisposisi: nowIso(),
      asalSurat: input.asalSurat,
      perihal: input.perihal,
      isiDisposisi: input.isiDisposisi,
      arahanTeknis: input.arahanTeknis ?? "",
      sifat: input.sifat,
      dibuatOlehId: currentUser.id,
      dibuatOlehNama: currentUser.displayName,
      dibuatOlehRole: currentUser.role,
      diverifikasiAdminId: hasAssignment && currentUser.role === "ADMIN" ? currentUser.id : undefined,
      diverifikasiAdminNama: hasAssignment && currentUser.role === "ADMIN" ? currentUser.displayName : undefined,
      picId: pic?.id ?? "",
      picNama: pic?.displayName ?? "(Belum ditetapkan)",
      picJabatan: pic?.jabatan ?? "-",
      tenggatWaktu: input.tenggatWaktu ?? daysFromNowIso(3),
      status: "BELUM_DIBACA",
      progress: 0,
      kendala: "",
      catatanAdmin: "",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    if (canUseFirebase()) await saveDisposisi(d);
     setDisposisi((prev) => [d, ...prev]);
    pushActivity({
      disposisiId: d.id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "CREATE",
      description: `Membuat disposisi baru: ${d.perihal}${pic ? ` → PIC ${pic.displayName}` : " (menunggu verifikasi admin)"}`,
    });
    if (pic?.id) {
      void createNotification({
        userId: pic.id,
        title: "Disposisi baru diterima",
        description: `${d.nomorAgenda} - ${d.perihal}. Status: Belum Dibaca.`,
        type: "WARNING",
        route: `/disposisi/${d.id}`,
        dedupeKey: `notif-create-${d.id}-${pic.id}`,
      }).catch(() => {});
    }
    // Alur: disposisi dari Pimpinan otomatis diteruskan ke Admin (notifikasi).
    if (currentUser.role === "PIMPINAN") {
      users.filter((u) => u.role === "ADMIN").forEach((admin) => {
        void createNotification({
          userId: admin.id,
          title: "Disposisi baru dari Pimpinan",
          description: `${d.nomorAgenda} - ${d.perihal}. Perlu verifikasi/parameter tindak lanjut.`,
          type: "INFO",
          route: `/disposisi/${d.id}`,
          dedupeKey: `notif-pimpinan-${d.id}-${admin.id}`,
        }).catch(() => {});
      });
    }
    return d;
  }, [disposisi.length, users, currentUser, pushActivity]);


  const updateDisposisi = useCallback(async (id: string, input: Partial<CreateDisposisiInput>) => {
    const existing = disposisi.find((d) => d.id === id);
    if (!existing) return;
    const pic = input.picId ? users.find((u) => u.id === input.picId) : null;
    const next = { ...existing, nomorSurat: input.nomorSurat?.trim() ?? existing.nomorSurat, tanggalSurat: input.tanggalSurat ?? existing.tanggalSurat, asalSurat: input.asalSurat?.trim() ?? existing.asalSurat, perihal: input.perihal?.trim() ?? existing.perihal, isiDisposisi: input.isiDisposisi?.trim() ?? existing.isiDisposisi, sifat: input.sifat ?? existing.sifat, arahanTeknis: input.arahanTeknis?.trim() ?? existing.arahanTeknis, tenggatWaktu: input.tenggatWaktu ?? existing.tenggatWaktu, picId: pic ? pic.id : (input.picId === "" ? "" : existing.picId), picNama: pic ? pic.displayName : (input.picId === "" ? "(Belum ditetapkan)" : existing.picNama), picJabatan: pic ? pic.jabatan : (input.picId === "" ? "-" : existing.picJabatan), updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      const pic = input.picId ? users.find((u) => u.id === input.picId) : null;
      return {
        ...d,
        nomorSurat: input.nomorSurat?.trim() ?? d.nomorSurat,
        tanggalSurat: input.tanggalSurat ?? d.tanggalSurat,
        asalSurat: input.asalSurat?.trim() ?? d.asalSurat,
        perihal: input.perihal?.trim() ?? d.perihal,
        isiDisposisi: input.isiDisposisi?.trim() ?? d.isiDisposisi,
        sifat: input.sifat ?? d.sifat,
        arahanTeknis: input.arahanTeknis?.trim() ?? d.arahanTeknis,
        tenggatWaktu: input.tenggatWaktu ?? d.tenggatWaktu,
        picId: pic ? pic.id : (input.picId === "" ? "" : d.picId),
        picNama: pic ? pic.displayName : (input.picId === "" ? "(Belum ditetapkan)" : d.picNama),
        picJabatan: pic ? pic.jabatan : (input.picId === "" ? "-" : d.picJabatan),
        updatedAt: nowIso(),
      };
    }));
    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "VERIFY",
      description: `Memperbarui data disposisi: ${input.perihal ?? id}`,
    });
  }, [users, currentUser, pushActivity, disposisi]);
  const verifyAndAssign = useCallback(async (id: string, input: VerifyDisposisiInput) => {
    const pic = users.find((u) => u.id === input.picId);
    if (!pic) return;
    const existing = disposisi.find((d) => d.id === id);
    if (!existing) return;
    const next = { ...existing, picId: pic.id, picNama: pic.displayName, picJabatan: pic.jabatan, arahanTeknis: input.arahanTeknis, tenggatWaktu: input.tenggatWaktu, catatanAdmin: input.catatanAdmin ?? existing.catatanAdmin, diverifikasiAdminId: currentUser.id, diverifikasiAdminNama: currentUser.displayName, status: (existing.status === "BELUM_DIBACA" || existing.status === "DIBACA") ? "BELUM_DIBACA" as const : existing.status, updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      return {
        ...d,
        picId: pic.id,
        picNama: pic.displayName,
        picJabatan: pic.jabatan,
        arahanTeknis: input.arahanTeknis,
        tenggatWaktu: input.tenggatWaktu,
        catatanAdmin: input.catatanAdmin ?? d.catatanAdmin,
        diverifikasiAdminId: currentUser.id,
        diverifikasiAdminNama: currentUser.displayName,
        // when (re)assigned, ensure it goes to PIC as unread unless already in progress/done
        status: (d.status === "BELUM_DIBACA" || d.status === "DIBACA") ? "BELUM_DIBACA" : d.status,
        updatedAt: nowIso(),
      };
    }));
    const d = disposisi.find((x) => x.id === id);
    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "VERIFY",
      description: `Memverifikasi & menetapkan PIC ${pic.displayName} untuk disposisi: ${d?.perihal ?? id}`,
    });
    void createNotification({
      userId: pic.id,
      title: "Disposisi ditugaskan ke Anda",
      description: `${d?.nomorAgenda ?? ""} - ${d?.perihal ?? "Disposisi"}. Status: Belum Dibaca.`,
      type: "WARNING",
      route: `/disposisi/${id}`,
      dedupeKey: `notif-assign-${id}-${pic.id}`,
    }).catch(() => {});
  }, [users, currentUser, disposisi, pushActivity]);

  const markAsRead = useCallback(async (id: string) => {
    const target = disposisi.find((d) => d.id === id);
    if (!target || target.status !== "BELUM_DIBACA" || currentUser.role !== "PIC" || currentUser.id !== target.picId) return;
    const next = { ...target, status: "DIBACA" as const, dibacaAt: nowIso(), updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (d.status !== "BELUM_DIBACA") return d;
      // Only the assigned PIC should trigger this
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId) return d;
      return { ...d, status: "DIBACA", dibacaAt: nowIso(), updatedAt: nowIso() };
    }));
    const d = disposisi.find((x) => x.id === id);
    if (d && d.status === "BELUM_DIBACA" && currentUser.role === "PIC" && currentUser.id === d.picId) {
      pushActivity({
        disposisiId: id,
        userId: currentUser.id,
        userName: currentUser.displayName,
        userRole: currentUser.role,
        action: "READ",
        description: `Membuka dan membaca disposisi: ${d.perihal}`,
      });
    }
  }, [currentUser, disposisi, pushActivity]);

  const startProcess = useCallback(async (id: string) => {
    const target = disposisi.find((d) => d.id === id);
    if (!target || (target.status !== "DIBACA" && target.status !== "BELUM_DIBACA") || currentUser.role !== "PIC" || currentUser.id !== target.picId) return;
    const next = { ...target, status: "PROSES" as const, dibacaAt: target.dibacaAt ?? nowIso(), diprosesAt: nowIso(), updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId) return d;
      if (d.status !== "DIBACA" && d.status !== "BELUM_DIBACA") return d;
      return { ...d, status: "PROSES", dibacaAt: d.dibacaAt ?? nowIso(), diprosesAt: nowIso(), updatedAt: nowIso() };
    }));
    const d = disposisi.find((x) => x.id === id);
    if (d && (d.status === "DIBACA" || d.status === "BELUM_DIBACA") && currentUser.role === "PIC" && currentUser.id === d.picId) {
      pushActivity({
        disposisiId: id,
        userId: currentUser.id,
        userName: currentUser.displayName,
        userRole: currentUser.role,
        action: "STATUS",
        description: `Mengubah status menjadi Proses Tindak Lanjut: ${d.perihal}`,
      });
    }
  }, [currentUser, disposisi, pushActivity]);

  const updateProgress = useCallback(async (id: string, progress: number, kendala: string) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    const target = disposisi.find((d) => d.id === id);
    if (!target || target.status !== "PROSES" || currentUser.role !== "PIC" || currentUser.id !== target.picId) return;
    const next = { ...target, progress: clamped, kendala: kendala.trim(), updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId) return d;
      if (d.status !== "PROSES") return d;
      return { ...d, progress: clamped, kendala: kendala.trim(), updatedAt: nowIso() };
    }));
    const d = disposisi.find((x) => x.id === id);
    if (d && d.status === "PROSES" && currentUser.role === "PIC" && currentUser.id === d.picId) {
      pushActivity({
        disposisiId: id,
        userId: currentUser.id,
        userName: currentUser.displayName,
        userRole: currentUser.role,
        action: "PROGRESS",
        description: `Memperbarui progress menjadi ${clamped}%${kendala ? " (ada kendala)" : ""}: ${d.perihal}`,
      });
    }
  }, [currentUser, disposisi, pushActivity]);

  const uploadBuktiAndComplete = useCallback(async (id: string, file: { name: string; type: string; size: number; dataUrl?: string; fileObj?: File }): Promise<{ ok: boolean; error?: string }> => {
    const d = disposisi.find((x) => x.id === id);
    if (!d) return { ok: false, error: "Disposisi tidak ditemukan." };
    if (currentUser.role !== "PIC" || currentUser.id !== d.picId) return { ok: false, error: "Anda tidak berhak mengubah disposisi ini." };
    if (d.status !== "PROSES") return { ok: false, error: "Status harus 'Proses Tindak Lanjut' sebelum mengunggah bukti pelaporan." };
    if (!file.name) return { ok: false, error: "File bukti pelaporan wajib diunggah." };

    let uploadedUrl = file.dataUrl;
    // Foto bukti menggunakan Cloudinary; dokumen tetap menggunakan Firebase Storage.
    if (file.fileObj && file.fileObj.type.startsWith("image/") && isCloudinaryConfigured) {
      try {
        const res = await uploadPhotoToCloudinary(file.fileObj, `dapuk/bukti/${id}`);
        uploadedUrl = res.secure_url;
      } catch {
        return { ok: false, error: "Foto gagal dikirim ke Cloudinary. Silakan coba lagi." };
      }
    } else if (canUseFirebase() && file.fileObj) {
      try {
        const res = await uploadEvidenceFile(id, file.fileObj);
        uploadedUrl = res.url;
      } catch {
        if (isFirebaseConfigured) {
          return { ok: false, error: "Bukti gagal dikirim ke penyimpanan server. Silakan coba lagi." };
        }
        // Fallback: simpan data URL lokal untuk file kecil jika storage tidak tersedia.
      }
    }

    const now = new Date();
    const deadline = new Date(d.tenggatWaktu);
    const onTime = now.getTime() <= deadline.getTime();
    const newStatus: DisposisiStatus = onTime ? "SELESAI_TEPAT" : "SELESAI_TERLAMBAT";
    const evidence = { id: uid("bukti"), name: file.name, type: file.type, size: file.size, dataUrl: uploadedUrl, uploadedAt: nowIso() };
    if (canUseFirebase()) {
      try {
        await saveDisposisi({ ...d, status: newStatus, progress: 100, buktiPelaporan: evidence, selesaiAt: nowIso(), updatedAt: nowIso() });
      } catch {
        return { ok: false, error: "Bukti berhasil diunggah tetapi perubahan disposisi gagal disimpan. Silakan coba lagi." };
      }
    }

    setDisposisi((prev) => prev.map((x) => {
      if (x.id !== id) return x;
      return {
        ...x,
        status: newStatus,
        progress: 100,
        buktiPelaporan: {
          id: uid("bukti"),
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl: uploadedUrl,
          uploadedAt: nowIso(),
        },
        selesaiAt: nowIso(),
        updatedAt: nowIso(),
      };
    }));

    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "COMPLETE",
      description: `Mengunggah bukti pelaporan dan menyelesaikan disposisi (${onTime ? "tepat waktu" : "melebihi tenggat"}): ${d.perihal}`,
    });

    return { ok: true };
  }, [currentUser, disposisi, pushActivity]);

  const upsertUser = useCallback(async (input: UpsertUserInput): Promise<{ ok: boolean; error?: string }> => {
    const username = input.username.trim().toLowerCase();
    if (!input.nama.trim() || !username) return { ok: false, error: "Nama dan username wajib diisi." };
    if (!canUseFirebase()) return { ok: false, error: "Firebase belum dikonfigurasi. Penyimpanan pengguna membutuhkan Firebase." };
    try {
      const payload: ManagedUserInput = { username, email: input.email || undefined, password: input.password, displayName: input.nama.trim(), nama: input.nama.trim(), nip: input.nip.trim(), jabatan: input.jabatan.trim(), unitKerja: input.unitKerja.trim(), role: input.role, isActive: input.isActive };
      if (input.id) await updateManagedUser(input.id, payload);
      else await createManagedUser(payload as ManagedUserInput & { password: string });
      return { ok: true };
    } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Gagal menyimpan pengguna." }; }
  }, []);

  const toggleUserActive = useCallback(async (id: string): Promise<{ ok: boolean; error?: string }> => {
    const target = users.find((u) => u.id === id);
    if (!target) return { ok: false, error: "Pengguna tidak ditemukan." };
    if (!canUseFirebase()) return { ok: false, error: "Firebase belum dikonfigurasi." };
    try {
      await setManagedUserActive(id, !target.isActive);
      setUsers((prev) => prev.map((u) => u.id === id ? { ...u, isActive: !target.isActive } : u));
      return { ok: true };
    } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Gagal mengubah status pengguna." }; }
  }, [users]);

  const value: DapukContextValue = {
    currentUser,
    users,
    disposisi: normalized,
    activities,
    getDisposisiById,
    visibleDisposisi,
    statsForCurrentUser,
    overallStats,
    unreadCountForCurrentUser,
    createDisposisi,
    updateDisposisi,
    verifyAndAssign,
    markAsRead,
    startProcess,
    updateProgress,
    uploadBuktiAndComplete,
    verifyReport,
    addIntervention,
    addActivity,
    upsertUser,
    toggleUserActive,
  };

  return <DapukContext.Provider value={value}>{children}</DapukContext.Provider>;
}

export function useDapuk() {
  const ctx = useContext(DapukContext);
  if (!ctx) throw new Error("useDapuk must be used within DapukProvider");
  return ctx;
}

function daysFromNowIso(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(16, 0, 0, 0);
  return d.toISOString();
}
