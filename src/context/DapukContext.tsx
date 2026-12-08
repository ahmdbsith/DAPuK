import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Disposisi, DisposisiStatus, UserProfile, ActivityLog, DashboardStats } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { canUseFirebase, saveDisposisi, createActivity as createActivityRemote, subscribeDisposisi, subscribeUsers, subscribeActivities } from "@/services/dapukApi";
import { uploadEvidenceFile, uploadSuratDasarFile } from "@/lib/firebase/storage";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isCloudinaryConfigured, uploadPhotoToCloudinary } from "@/lib/cloudinary";
import { createManagedUser, updateManagedUser, setManagedUserActive, type ManagedUserInput } from "@/services/userAdminApi";
import { createNotification } from "@/services/notifications";
import { applyAutoStatus, computeStats } from "@/lib/utils/disposisi";
export { applyAutoStatus, computeStats } from "@/lib/utils/disposisi";

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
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
  suratDasarFile?: File | null;
}

export interface VerifyDisposisiInput {
  picId: string;
  arahanTeknis: string;
  tenggatWaktu: string;
  catatanAdmin?: string;
}

export interface CompleteMissingParametersInput {
  arahanTeknis?: string;
  tenggatWaktu?: string;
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
  verifyAndAssign: (id: string, input: VerifyDisposisiInput) => Promise<void>;
  completeMissingParameters: (id: string, input: CompleteMissingParametersInput) => Promise<void>;
  markAsRead: (id: string) => void | Promise<void>;
  startProcess: (id: string) => void | Promise<void>;
  updateProgress: (id: string, progress: number, kendala: string) => void | Promise<void>;
  uploadBuktiAndComplete: (id: string, file: { name: string; type: string; size: number; dataUrl?: string; fileObj?: File }) => Promise<{ ok: boolean; error?: string }>;
  verifyReport: (id: string, approved: boolean, note?: string) => Promise<void>;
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
  const [clockTick, setClockTick] = useState(0);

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
      setClockTick((tick) => tick + 1);
    };
    tick();
    const t = window.setInterval(tick, 30_000);
    return () => window.clearInterval(t);
  }, []);

  // Scope listeners to the current account so Firestore rules can authorize each query.
  useEffect(() => {
    setDisposisi([]);
    setActivities([]);
    setUsers([]);
    if (!canUseFirebase() || !currentUser.id) return;

    const onErr = (error: unknown) => {
      window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: error instanceof Error ? error.message : "Gagal memuat data Firestore." } }));
    };

    const unsubDisposisi = subscribeDisposisi((items) => {
      setDisposisi(Array.isArray(items) ? (items as Disposisi[]) : []);
    }, onErr, currentUser.role, currentUser.id);

    const unsubUsers = currentUser.role === "PIC"
      ? () => {}
      : subscribeUsers((items) => {
          setUsers(Array.isArray(items) ? (items as UserProfile[]) : []);
        }, onErr);

    const unsubActivities = subscribeActivities((items) => {
      // sudah di-limit & diurutkan terbaru di service
      setActivities(Array.isArray(items) ? (items as ActivityLog[]) : []);
    }, onErr, currentUser.role, currentUser.id);

    return () => {
      try { unsubDisposisi(); } catch { /* noop */ }
      try { unsubUsers(); } catch { /* noop */ }
      try { unsubActivities(); } catch { /* noop */ }
    };
  }, [currentUser.id, currentUser.role]);

  const normalized = useMemo(() => disposisi.map(applyAutoStatus), [disposisi, clockTick]);

  const getDisposisiById = useCallback((id: string) => normalized.find((d) =>
    d.id === id && (currentUser.role !== "PIC" || (d.picId === currentUser.id && !!d.diverifikasiAdminId)),
  ), [normalized, currentUser]);

  const visibleDisposisi = useMemo(() => {
    if (currentUser.role === "PIC") {
      return normalized.filter((d) => d.picId === currentUser.id && !!d.diverifikasiAdminId);
    }
    // Pimpinan & Admin see all
    return normalized;
  }, [normalized, currentUser]);

  const statsForCurrentUser = useMemo(() => {
    if (currentUser.role === "PIC") {
      return computeStats(visibleDisposisi);
    }
    return computeStats(normalized);
  }, [normalized, currentUser, visibleDisposisi]);

  const overallStats = useMemo(() => computeStats(normalized), [normalized]);

  const unreadCountForCurrentUser = useMemo(() => {
    if (currentUser.role === "PIC") {
      return visibleDisposisi.filter((d) => d.status === "BELUM_DIBACA").length;
    }
    // for admin/pimpinan show count of BELUM_DIBACA (unopened by PIC) as indicator
    return normalized.filter((d) => d.status === "BELUM_DIBACA").length;
  }, [normalized, currentUser, visibleDisposisi]);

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
    if (currentUser.role !== "ADMIN") throw new Error("Hanya Admin yang dapat memverifikasi laporan.");
    const target = disposisi.find((item) => item.id === id);
    if (!target?.buktiPelaporan) throw new Error("Bukti pelaporan belum tersedia.");
    const timestamp = nowIso();
    const next = {
      ...target,
      catatanAdmin: note || target.catatanAdmin,
      status: approved ? target.status : "PROSES" as const,
      progress: approved ? target.progress : Math.min(target.progress, 99),
      laporanDiverifikasiAt: approved ? timestamp : undefined,
      laporanDiverifikasiOleh: approved ? currentUser.displayName : undefined,
      perluRevisi: !approved,
      updatedAt: timestamp,
    };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Verifikasi laporan gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((item) => item.id === id ? next : item));
    pushActivity({ disposisiId: id, userId: currentUser.id, userName: currentUser.displayName, userRole: currentUser.role,
      action: approved ? "VERIFY_REPORT" : "REVISION_REPORT",
      description: `${approved ? "Memverifikasi" : "Mengembalikan untuk revisi"} laporan: ${target.perihal}${note ? ` — ${note}` : ""}` });
  }, [currentUser, disposisi, pushActivity]);

  const createDisposisi = useCallback(async (input: CreateDisposisiInput): Promise<Disposisi> => {
    if (currentUser.role !== "ADMIN" && currentUser.role !== "PIMPINAN") {
      throw new Error("Akun PIC tidak memiliki kewenangan membuat disposisi.");
    }
    if (!input.nomorSurat.trim() || !input.asalSurat.trim() || !input.perihal.trim() || !input.isiDisposisi.trim()) {
      throw new Error("Nomor surat, asal surat, perihal, dan isi disposisi wajib diisi.");
    }
    if (!input.picId) throw new Error("Pilih PIC yang diusulkan untuk disposisi ini.");
    const seq = (disposisi.length + 1).toString().padStart(3, "0");
    const pic = users.find((user) => user.id === input.picId && user.role === "PIC" && user.isActive);
    if (!pic) throw new Error("PIC tidak ditemukan atau akun PIC sedang nonaktif.");
    const adminAssignment = currentUser.role === "ADMIN";
    const arahanTeknis = input.arahanTeknis?.trim() ?? "";
    const tenggatWaktu = input.tenggatWaktu?.trim() ?? "";
    const deadline = tenggatWaktu ? new Date(tenggatWaktu).getTime() : Number.NaN;
    const hasDeadline = Number.isFinite(deadline) && deadline > Date.now();
    const hasCompleteParams = !!arahanTeknis && hasDeadline;

    if (adminAssignment && !hasCompleteParams) {
      throw new Error("Admin wajib mengisi arahan teknis dan tenggat waktu yang akan datang.");
    }
    if (tenggatWaktu && !hasDeadline) {
      throw new Error("Tenggat waktu harus tanggal/jam yang valid dan belum lewat.");
    }

    const timestamp = nowIso();
    const disposisiId = uid("dsp");

    let suratDasar: Disposisi["suratDasar"] | undefined;
    if (input.suratDasarFile) {
      const file = input.suratDasarFile;
      if (file.type !== "application/pdf") {
        throw new Error("Surat dasar disposisi harus berupa file PDF.");
      }
      if (file.size <= 0 || file.size > 15 * 1024 * 1024) {
        throw new Error(`Ukuran surat dasar maksimal 15 MB (ukuran file: ${(file.size / (1024 * 1024)).toFixed(2)} MB).`);
      }
      const res = await uploadSuratDasarFile(disposisiId, file);
      suratDasar = {
        id: uid("lamp"),
        name: file.name,
        type: file.type,
        size: file.size,
        dataUrl: res.url,
        uploadedAt: timestamp,
      };
    }

    const d: Disposisi = {
      id: disposisiId,
      nomorAgenda: `${seq}/DSP/SMP/${new Date().getFullYear()}`,
      nomorSurat: input.nomorSurat.trim(),
      tanggalSurat: input.tanggalSurat,
      tanggalDisposisi: timestamp,
      asalSurat: input.asalSurat.trim(),
      perihal: input.perihal.trim(),
      isiDisposisi: input.isiDisposisi.trim(),
      arahanTeknis,
      sifat: input.sifat,
      dibuatOlehId: currentUser.id,
      dibuatOlehNama: currentUser.displayName,
      dibuatOlehRole: currentUser.role,
      diverifikasiAdminId: adminAssignment ? currentUser.id : undefined,
      diverifikasiAdminNama: adminAssignment ? currentUser.displayName : undefined,
      picId: pic.id,
      picNama: pic.displayName,
      picJabatan: pic.jabatan,
      tenggatWaktu: hasDeadline ? tenggatWaktu : "",
      status: "BELUM_DIBACA",
      progress: 0,
      kendala: "",
      catatanAdmin: "",
      ...(suratDasar ? { suratDasar } : {}),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    if (canUseFirebase()) await saveDisposisi(d);
    setDisposisi((prev) => [d, ...prev]);
    pushActivity({
      disposisiId: d.id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "CREATE",
      description: `Membuat disposisi baru: ${d.perihal}${adminAssignment ? ` → PIC ${pic.displayName}` : hasCompleteParams ? ` → usulan PIC ${pic.displayName} (parameter awal dari Pimpinan, menunggu verifikasi Admin)` : ` → usulan PIC ${pic.displayName} (menunggu Admin melengkapi parameter)`}`,
    });
    if (adminAssignment) {
      void createNotification({
        userId: pic.id,
        title: "Disposisi ditugaskan ke Anda",
        description: `${d.nomorAgenda} - ${d.perihal}. Status: Belum Dibaca.`,
        type: "WARNING",
        route: `/disposisi/${d.id}`,
        dedupeKey: `notif-assign-${d.id}-${pic.id}`,
      }).catch(() => {});
    }
    // Alur: disposisi dari Pimpinan otomatis diteruskan ke Admin (notifikasi).
    if (currentUser.role === "PIMPINAN") {
      users.filter((u) => u.role === "ADMIN" && u.isActive !== false).forEach((admin) => {
        void createNotification({
          userId: admin.id,
          title: "Disposisi baru dari Pimpinan",
          description: hasCompleteParams
            ? `${d.nomorAgenda} - ${d.perihal}. Parameter awal sudah diisi Pimpinan, silakan verifikasi.`
            : `${d.nomorAgenda} - ${d.perihal}. Perlu menetapkan/melengkapi arahan teknis dan tenggat waktu.`,
          type: "INFO",
          route: `/disposisi/${d.id}`,
          dedupeKey: `notif-pimpinan-${d.id}-${admin.id}`,
        }).catch(() => {});
      });
    }
    return d;
  }, [disposisi.length, users, currentUser, pushActivity]);


  const updateDisposisi = useCallback(async (id: string, input: Partial<CreateDisposisiInput>) => {
    if (currentUser.role !== "ADMIN") throw new Error("Hanya Admin yang dapat mengubah data dan parameter disposisi.");
    const existing = disposisi.find((d) => d.id === id);
    if (!existing) throw new Error("Disposisi tidak ditemukan.");
    const picId = input.picId ?? existing.picId;
    const pic = users.find((user) => user.id === picId && user.role === "PIC" && user.isActive);
    if (!pic) throw new Error("Pilih PIC aktif sebelum menyimpan disposisi.");
    const arahanTeknis = input.arahanTeknis?.trim() ?? existing.arahanTeknis;
    const tenggatWaktu = input.tenggatWaktu ?? existing.tenggatWaktu;
    const deadline = tenggatWaktu ? new Date(tenggatWaktu).getTime() : Number.NaN;
    if (!arahanTeknis || !Number.isFinite(deadline) || deadline <= Date.now()) {
      throw new Error("Arahan teknis dan tenggat waktu yang akan datang wajib diisi.");
    }
    const reassigned = existing.picId !== pic.id;
    if (reassigned && (existing.progress > 0 || existing.buktiPelaporan)) {
      throw new Error("PIC tidak dapat diganti setelah progress atau bukti pelaporan tercatat.");
    }
    const next: Disposisi = {
      ...existing,
      nomorSurat: input.nomorSurat?.trim() ?? existing.nomorSurat,
      tanggalSurat: input.tanggalSurat ?? existing.tanggalSurat,
      asalSurat: input.asalSurat?.trim() ?? existing.asalSurat,
      perihal: input.perihal?.trim() ?? existing.perihal,
      isiDisposisi: input.isiDisposisi?.trim() ?? existing.isiDisposisi,
      sifat: input.sifat ?? existing.sifat,
      arahanTeknis,
      tenggatWaktu,
      picId: pic.id,
      picNama: pic.displayName,
      picJabatan: pic.jabatan,
      diverifikasiAdminId: currentUser.id,
      diverifikasiAdminNama: currentUser.displayName,
      status: reassigned ? "BELUM_DIBACA" : existing.status,
      updatedAt: nowIso(),
    };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((item) => item.id === id ? next : item));
    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "VERIFY",
      description: `Memperbarui data disposisi: ${input.perihal ?? id}${reassigned ? ` dan menetapkan PIC ${pic.displayName}` : ""}`,
    });
    if (reassigned || !existing.diverifikasiAdminId) {
      void createNotification({
        userId: pic.id,
        title: "Disposisi ditugaskan ke Anda",
        description: `${next.nomorAgenda} - ${next.perihal}. Status: Belum Dibaca.`,
        type: "WARNING",
        route: `/disposisi/${id}`,
        dedupeKey: `notif-assign-${id}-${pic.id}`,
      }).catch(() => {});
    }
  }, [users, currentUser, pushActivity, disposisi]);

  const verifyAndAssign = useCallback(async (id: string, input: VerifyDisposisiInput) => {
    if (currentUser.role !== "ADMIN") throw new Error("Hanya Admin yang dapat menetapkan parameter tindak lanjut.");
    const existing = disposisi.find((d) => d.id === id);
    if (!existing) throw new Error("Disposisi tidak ditemukan.");
    const pic = users.find((user) => user.id === input.picId && user.role === "PIC" && user.isActive);
    if (!pic) throw new Error("Pilih PIC aktif untuk disposisi ini.");
    const deadline = new Date(input.tenggatWaktu).getTime();
    if (!input.arahanTeknis.trim() || !Number.isFinite(deadline) || deadline <= Date.now()) {
      throw new Error("Arahan teknis dan tenggat waktu yang akan datang wajib diisi.");
    }
    if (existing.picId !== pic.id && (existing.progress > 0 || existing.buktiPelaporan)) {
      throw new Error("PIC tidak dapat diganti setelah progress atau bukti pelaporan tercatat.");
    }
    const reassigned = existing.picId !== pic.id;
    const next: Disposisi = {
      ...existing,
      picId: pic.id,
      picNama: pic.displayName,
      picJabatan: pic.jabatan,
      arahanTeknis: input.arahanTeknis.trim(),
      tenggatWaktu: input.tenggatWaktu,
      catatanAdmin: input.catatanAdmin ?? existing.catatanAdmin,
      diverifikasiAdminId: currentUser.id,
      diverifikasiAdminNama: currentUser.displayName,
      status: reassigned || existing.status === "BELUM_DIBACA" || existing.status === "DIBACA"
        ? "BELUM_DIBACA"
        : existing.status,
      updatedAt: nowIso(),
    };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((item) => item.id === id ? next : item));
    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "VERIFY",
      description: `Memverifikasi & menetapkan PIC ${pic.displayName} untuk disposisi: ${existing.perihal}`,
    });
    if (reassigned || !existing.diverifikasiAdminId) {
      void createNotification({
        userId: pic.id,
        title: "Disposisi ditugaskan ke Anda",
        description: `${next.nomorAgenda} - ${next.perihal}. Status: Belum Dibaca.`,
        type: "WARNING",
        route: `/disposisi/${id}`,
        dedupeKey: `notif-assign-${id}-${pic.id}`,
      }).catch(() => {});
    }
  }, [users, currentUser, disposisi, pushActivity]);

  const completeMissingParameters = useCallback(async (id: string, input: CompleteMissingParametersInput) => {
    if (currentUser.role !== "PIMPINAN") {
      throw new Error("Hanya Pimpinan yang dapat melengkapi parameter tindak lanjut sebagai cadangan Admin.");
    }
    const existing = disposisi.find((d) => d.id === id);
    if (!existing) throw new Error("Disposisi tidak ditemukan.");
    if (existing.diverifikasiAdminId || existing.status !== "BELUM_DIBACA" || existing.progress !== 0 || existing.buktiPelaporan) {
      throw new Error("Parameter hanya dapat dilengkapi sebelum disposisi diverifikasi dan mulai ditindaklanjuti.");
    }
    if (!existing.picId) throw new Error("PIC harus ditetapkan Admin sebelum Pimpinan melengkapi parameter.");

    const needsArahan = !existing.arahanTeknis.trim();
    const needsDeadline = !existing.tenggatWaktu;
    if (!needsArahan && !needsDeadline) throw new Error("Arahan teknis dan tenggat waktu sudah terisi.");

    const arahanTeknis = needsArahan ? input.arahanTeknis?.trim() ?? "" : existing.arahanTeknis;
    const tenggatWaktu = needsDeadline ? input.tenggatWaktu ?? "" : existing.tenggatWaktu;
    const deadline = tenggatWaktu ? new Date(tenggatWaktu).getTime() : Number.NaN;
    if (!arahanTeknis || !Number.isFinite(deadline) || deadline <= Date.now()) {
      throw new Error("Arahan teknis dan tenggat waktu yang akan datang wajib dilengkapi.");
    }

    const pic = users.find((user) => user.id === existing.picId && user.role === "PIC" && user.isActive);
    if (!pic) throw new Error("PIC disposisi tidak ditemukan atau akunnya sedang nonaktif.");

    const next: Disposisi = {
      ...existing,
      arahanTeknis,
      tenggatWaktu,
      diverifikasiAdminId: currentUser.id,
      diverifikasiAdminNama: currentUser.displayName,
      updatedAt: nowIso(),
    };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Parameter tindak lanjut gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((item) => item.id === id ? next : item));
    pushActivity({
      disposisiId: id,
      userId: currentUser.id,
      userName: currentUser.displayName,
      userRole: currentUser.role,
      action: "VERIFY",
      description: `Melengkapi parameter tindak lanjut yang kosong dan meneruskan disposisi kepada PIC ${pic.displayName}: ${existing.perihal}`,
    });
    void createNotification({
      userId: pic.id,
      title: "Disposisi ditugaskan ke Anda",
      description: `${next.nomorAgenda} - ${next.perihal}. Status: Belum Dibaca.`,
      type: "WARNING",
      route: `/disposisi/${id}`,
      dedupeKey: `notif-assign-${id}-${pic.id}`,
    }).catch(() => {
      window.dispatchEvent(new CustomEvent("dapuk-sync-error", {
        detail: { message: "Parameter tersimpan, tetapi notifikasi kepada PIC gagal dikirim." },
      }));
    });
  }, [users, currentUser, disposisi, pushActivity]);

  const markAsRead = useCallback(async (id: string) => {
    const target = disposisi.find((d) => d.id === id);
    if (!target || !target.diverifikasiAdminId || target.status !== "BELUM_DIBACA" || currentUser.role !== "PIC" || currentUser.id !== target.picId) return;
    const next = { ...target, status: "DIBACA" as const, dibacaAt: nowIso(), updatedAt: nowIso() };
    if (canUseFirebase()) { try { await saveDisposisi(next); } catch { window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } })); return; } }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (d.status !== "BELUM_DIBACA") return d;
      // Only the assigned PIC should trigger this
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId || !d.diverifikasiAdminId) return d;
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
    if (!target || !target.diverifikasiAdminId || (target.status !== "DIBACA" && target.status !== "BELUM_DIBACA") || currentUser.role !== "PIC" || currentUser.id !== target.picId) {
      throw new Error("Disposisi ini belum dapat dimulai oleh akun Anda.");
    }
    const next = { ...target, status: "PROSES" as const, dibacaAt: target.dibacaAt ?? nowIso(), diprosesAt: nowIso(), updatedAt: nowIso() };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId || !d.diverifikasiAdminId) return d;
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
    const clamped = Math.max(0, Math.min(99, Math.round(progress)));
    const target = disposisi.find((d) => d.id === id);
    if (!target || !target.diverifikasiAdminId || (target.status !== "PROSES" && target.status !== "BELUM_SELESAI") || currentUser.role !== "PIC" || currentUser.id !== target.picId) {
      throw new Error("Progress hanya dapat diperbarui pada disposisi aktif milik Anda.");
    }
    const next = { ...target, progress: clamped, kendala: kendala.trim(), updatedAt: nowIso() };
    if (canUseFirebase()) {
      try {
        await saveDisposisi(next);
      } catch (error) {
        window.dispatchEvent(new CustomEvent("dapuk-sync-error", { detail: { message: "Perubahan disposisi gagal disimpan ke server." } }));
        throw error;
      }
    }
    setDisposisi((prev) => prev.map((d) => {
      if (d.id !== id) return d;
      if (currentUser.role !== "PIC" || currentUser.id !== d.picId || !d.diverifikasiAdminId) return d;
      if (d.status !== "PROSES" && d.status !== "BELUM_SELESAI") return d;
      return { ...d, progress: clamped, kendala: kendala.trim(), updatedAt: nowIso() };
    }));
    const d = disposisi.find((x) => x.id === id);
    if (d && (d.status === "PROSES" || d.status === "BELUM_SELESAI") && currentUser.role === "PIC" && currentUser.id === d.picId) {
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
    if (!d.diverifikasiAdminId) return { ok: false, error: "Disposisi belum diverifikasi." };
    if (d.status !== "PROSES" && d.status !== "BELUM_SELESAI") return { ok: false, error: "Status harus 'Proses Tindak Lanjut' sebelum mengunggah bukti pelaporan." };
    if (!file.name) return { ok: false, error: "File bukti pelaporan wajib diunggah." };
    if (file.size <= 0) return { ok: false, error: "File bukti kosong atau gagal dibaca." };
    if (file.size > 15 * 1024 * 1024) return { ok: false, error: `Ukuran file melebihi batas 15 MB (${(file.size / (1024 * 1024)).toFixed(2)} MB).` };
    const deadline = new Date(d.tenggatWaktu);
    if (!Number.isFinite(deadline.getTime())) return { ok: false, error: "Tenggat waktu belum ditetapkan Admin." };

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
      } catch (error) {
        if (isFirebaseConfigured) {
          const detail = error instanceof Error ? error.message : "Terjadi kesalahan saat upload.";
          return { ok: false, error: `Bukti gagal dikirim ke penyimpanan server. ${detail}` };
        }
        // Fallback: simpan data URL lokal untuk file kecil jika storage tidak tersedia.
      }
    }

    const now = new Date();
    const onTime = now.getTime() <= deadline.getTime();
    const newStatus: DisposisiStatus = onTime ? "SELESAI_TEPAT" : "SELESAI_TERLAMBAT";
    const completedAt = nowIso();
    const evidence = {
      id: uid("bukti"),
      name: file.name,
      type: file.type,
      size: file.size,
      ...(uploadedUrl ? { dataUrl: uploadedUrl } : {}),
      uploadedAt: completedAt,
    };
    if (canUseFirebase()) {
      try {
        await saveDisposisi({ ...d, status: newStatus, progress: 100, buktiPelaporan: evidence, selesaiAt: completedAt, updatedAt: completedAt });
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
        buktiPelaporan: evidence,
        selesaiAt: completedAt,
        updatedAt: completedAt,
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
    completeMissingParameters,
    markAsRead,
    startProcess,
    updateProgress,
    uploadBuktiAndComplete,
    verifyReport,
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
