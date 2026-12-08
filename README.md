# DAPuK — Dashboard Pantau Kinerja

**DAPuK (Dashboard Pantau Kinerja)** adalah aplikasi web untuk memonitoring tindak lanjut disposisi di **Kecamatan Sampung, Kabupaten Ponorogo**. Aplikasi ini membantu Pimpinan, Admin, dan PIC memantau disposisi, progres tindak lanjut, kendala, bukti pelaporan, serta rekap kinerja secara real-time.

> Dasar SOP: **SOP No. 065/01/SOP-DAPUK/405.30.08/2026** (DAPuK Kecamatan Sampung).

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Peran & Hak Akses (SOP)](#peran--hak-akses-sop)
- [Alur SOP DAPuK](#alur-sop-dapuk)
- [Statistik Kinerja](#statistik-kinerja)
- [Tech Stack](#tech-stack)
- [Struktur Project](#struktur-project)
- [Persiapan & Instalasi](#persiapan--instalasi)
- [Environment Variable](#environment-variable)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Script NPM](#script-npm)
- [Firebase & Data](#firebase--data)
- [Notifikasi (In-App + Web Push)](#notifikasi-in-app--web-push)
- [Caching & Hemat Biaya](#caching--hemat-biaya)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Keamanan](#keamanan)
- [Pengembang](#pengembang)
- [Lisensi](#lisensi)

---

## Fitur Utama

- **Login username + password** (Firebase Auth, mapping username internal).
- **Dashboard kinerja** (ringkasan statistik disposisi, chart, aktivitas terbaru).
- **Manajemen disposisi** (buat, lihat detail, filter, status, tenggat, prioritas).
- **Alur tindak lanjut PIC** (ubah status, progress %, kendala, upload bukti/laporan).
- **Status otomatis** berdasarkan tenggat dan penyelesaian (tepat waktu / terlambat / belum selesai).
- **Surat Masuk & Surat Keluar** (register administrasi).
- **Laporan & rekap** (kinerja, per PIC, bulanan, keterlambatan, matriks, export CSV).
- **Notifikasi in-app** (Firestore) + **Web Push/FCM** (VAPID) ke perangkat.
- **Audit trail / aktivitas** pengguna.
- **Manajemen pengguna** (Admin).
- **Mode gelap/terang** (dark/light mode).
- **UI responsif** (desktop & mobile).
- **PWA/service worker** (cache aset, fallback offline, push notification).
- **Skeleton loading** per halaman.
- **Error boundary** dengan detail error + tombol salin/muat ulang.

## Peran & Hak Akses (SOP)

DAPuK memiliki tiga level akun dengan pembatasan akses berbasis peran di antarmuka dan Firestore.

### Pimpinan
- Dapat membuat disposisi.
- Dapat memilih PIC saat membuat disposisi.
- Tidak dapat mengubah disposisi setelah dibuat.
- Tidak dapat mengisi arahan teknis atau tenggat waktu.
- Disposisi otomatis masuk ke alur Administrator melalui notifikasi.
- Dapat melihat overview dan statistik keseluruhan.
- Dapat melihat detail disposisi, tetapi tidak dapat memverifikasi laporan atau mengubah parameter tindak lanjut.

### Administrator
- Dapat membuat/input disposisi.
- Dapat memverifikasi disposisi dari Pimpinan.
- Wajib memilih PIC.
- Wajib mengisi arahan teknis.
- Wajib menetapkan tenggat waktu.
- Tersedia preset tenggat **+1 hari**, **+3 hari**, dan **+7 hari**.
- Dapat mengubah parameter disposisi.
- Dapat memverifikasi laporan PIC atau meminta revisi.
- Dapat melihat overview dan seluruh statistik.
- Dapat mengelola pengguna.

### PIC
- Hanya dapat melihat disposisi yang ditugaskan kepadanya.
- Hanya dapat melihat statistik miliknya sendiri.
- Dapat mengubah alur status tindak lanjut.
- Dapat mengisi progress **0–100%**.
- Dapat mengisi kendala apabila ada hambatan.
- Dapat mengunggah laporan/bukti hasil kerja.
- Upload bukti otomatis mengubah status menjadi selesai sesuai tenggat.
- Tidak dapat mengubah PIC, arahan, tenggat, data utama, atau disposisi milik pengguna lain.
- Nilai kendala dibersihkan dengan trim sebelum disimpan.

## Alur SOP DAPuK

1. **Pimpinan** login, membuat disposisi, dan memilih PIC. Disposisi diteruskan secara sistem kepada Administrator melalui notifikasi.
2. **Administrator** memverifikasi disposisi, memastikan PIC, mengisi arahan teknis, dan menetapkan tenggat waktu.
3. **PIC** menerima disposisi yang ditugaskan, mengubah status menjadi dibaca/proses, mengisi progress dan kendala, lalu mengunggah laporan/bukti saat pekerjaan selesai.
4. **Sistem** menjalankan countdown berdasarkan tenggat dan otomatis menandai disposisi yang melewati tenggat sebagai **Belum Selesai**.
5. Upload bukti oleh PIC menetapkan status penyelesaian secara otomatis menjadi **Selesai Tepat Waktu** atau **Selesai Melebihi Waktu**.
6. **Administrator** dapat memverifikasi laporan atau meminta revisi. **Pimpinan** memantau detail, overview, dan hasil keseluruhan tanpa mengubah parameter tindak lanjut.

## Statistik Kinerja

DAPuK menggunakan lima metrik utama:

1. **Jumlah Disposisi**
2. **Tertindaklanjuti**
3. **Tidak Tertindaklanjuti**
4. **TL Tepat Waktu**
5. **TL Melebihi Waktu**

Cakupan statistik:
- **Pimpinan dan Administrator:** overview serta statistik keseluruhan.
- **PIC:** statistik pribadi berdasarkan disposisi yang ditugaskan kepada akun tersebut.
- **Pimpinan dan Administrator:** rekap kinerja per PIC.
- Metrik digunakan pada dashboard, laporan kinerja, rekap PIC, matriks bulanan, laporan bulanan, dan laporan keterlambatan.

## Tech Stack

### Frontend
- **React 18** + **TypeScript**
- **Vite 5** (build tool/dev server)
- **React Router DOM 7** (routing SPA)
- **Tailwind CSS 3** + `tailwindcss-animate`
- **Radix UI Slot + Progress** (primitif UI yang digunakan)
- **Lucide React** (ikon)
- **Recharts** (grafik dashboard/laporan)
- **date-fns** (utilitas tanggal)
- **Sonner** (toast/notification UI)
- **class-variance-authority, clsx, tailwind-merge** (utility styling)

### Backend / Service
- **Firebase Auth** (autentikasi)
- **Cloud Firestore** (database real-time)
- **Firebase Admin SDK** (server-side verifikasi/admin user/push)
- **Cloudinary** (foto/avatar, bukti pelaporan, dan surat dasar PDF)
- **Web Push (VAPID)** + Service Worker (notifikasi push)
- **Vercel Serverless Functions** (`/api`) untuk endpoint push/user admin

### Dokumen/Utilitas
- **pdfjs-dist** (preview PDF)

### Tooling
- **TypeScript 5**
- **ESLint/Typecheck via `tsc --noEmit`**
- **Firebase Emulator** (rules test)
- **Script tools `.mts`** untuk cek env/firebase/push/security/deadcode/routes/smoke data

## Struktur Project

```text
DAPuK/
├── api/                          # Vercel serverless API endpoints
│   ├── notifications.ts          # Endpoint push notification
│   └── users/                    # Endpoint manajemen user (admin)
├── public/
│   ├── sw.js                     # Service Worker (cache + push)
│   ├── manifest.json             # PWA manifest
│   └── dapuk.svg / dapuk.webp    # Aset logo
├── scripts/
│   ├── seed-dapuk-users.ts       # Seed/provision akun
│   ├── send-push.ts              # Uji kirim push
│   ├── test-rules.ts             # Test Firestore/Storage rules
│   ├── test-sop.ts               # Test logika SOP
│   └── tools/                    # Script bantuan development
│       ├── check-deadcode.mts
│       ├── check-env.mts
│       ├── check-fcm.mts
│       ├── check-firebase.mts
│       ├── check-notification-flow.mts
│       ├── check-push.mts
│       ├── check-routes.mts
│       ├── check-security.mts
│       ├── migrate-firebase.mts
│       └── smoke-data.mts
├── server/                       # Handler server-side (Firebase Admin/Push/User)
│   ├── firebaseAdmin.ts
│   ├── pushNotifications.ts
│   ├── pushNotificationsHandler.ts
│   └── userAdminHandler.ts
├── src/
│   ├── app/                      # App shell, router, providers
│   ├── components/               # UI & komponen modular
│   │   ├── ui/                   # Komponen dasar UI
│   │   ├── shared/               # Komponen umum (skeleton, error boundary, dll.)
│   │   ├── layout/               # Layout dashboard/topbar/sidebar
│   │   ├── dashboard/            # Komponen dashboard
│   │   ├── disposisi-list/       # Komponen daftar disposisi
│   │   ├── disposisi-detail/     # Komponen detail disposisi
│   │   ├── surat-keluar/         # Komponen surat keluar
│   │   └── diagnostics/          # Diagnostik push/notifikasi
│   ├── constants/                # Konstanta app/menu/meta
│   ├── context/                  # AuthContext, DapukContext
│   ├── hooks/                    # Custom hooks
│   ├── lib/                      # Firebase, utils, push, helper
│   ├── pages/                    # Halaman aplikasi
│   ├── services/                 # Service API/Firestore/notifications
│   ├── types/                    # TypeScript types
│   ├── index.css                 # Global styles
│   └── main.tsx                  # Entry point
├── .env.example                  # Contoh environment variable
├── .gitignore
├── .vercelignore
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── storage.dapuk.rules
├── vercel.json                   # Konfigurasi deploy Vercel
├── vite.config.ts
├── tailwind.config.js
├── package.json
└── README.md
```

## Persiapan & Instalasi

### Prasyarat
- **Node.js >= 20**
- **npm**
- Project **Firebase** (Auth + Firestore)
- Akun **Cloudinary** (unsigned upload preset)
- (Opsional) VAPID key pair untuk Web Push

### Instalasi

```bash
npm install
```

## Environment Variable

Salin dari `.env.example` lalu isi nilai yang sesuai.

```bash
cp .env.example .env
```

### Firebase Client (Vite)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (opsional)
- `VITE_APP_AUTH_MODE=firebase`

### Cloudinary (public)
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

> Preset harus **unsigned** dan mengizinkan format **PDF, JPG, PNG, DOC, DOCX** (maksimal 15 MB). Seluruh foto, bukti pelaporan, dan surat dasar PDF disimpan di Cloudinary.

> **Wajib sekali setup:** buka **Cloudinary Console → Settings → Security** lalu aktifkan **Allow delivery of PDF and ZIP files**. Tanpa opsi ini, file PDF berhasil diunggah tetapi akan gagal dibuka (HTTP 401 `deny or ACL failure`).

> Jangan pernah menaruh `CLOUDINARY_API_SECRET` dengan prefix `VITE_`.

### Cloudinary Admin (server)
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

> Dipakai server untuk membersihkan aset Cloudinary lama saat foto profil diganti atau akun pengguna dihapus. Bersifat best-effort dan tidak menggagalkan operasi utama bila tidak diisi.

### Web Push / VAPID
- `VITE_VAPID_PUBLIC_KEY` (client)
- `VAPID_PUBLIC_KEY` (server)
- `VAPID_PRIVATE_KEY` (server)
- `VAPID_SUBJECT` (contoh: `mailto:admin@ponorogo.go.id`)

### Firebase Admin (server only)
- `FIREBASE_SERVICE_ACCOUNT` (JSON service account 1 baris atau base64 JSON)

## Menjalankan Aplikasi

### Development
```bash
npm run dev
```

### Build Production
```bash
npm run build
```

### Preview Build
```bash
npm run preview
```

## Script NPM

| Script | Fungsi |
|---|---|
| `npm run dev` | Menjalankan Vite dev server |
| `npm run build` | Typecheck + build production |
| `npm run preview` | Preview hasil build |
| `npm run lint` | Typecheck (`tsc --noEmit`) |
| `npm run typecheck:server` | Typecheck kode server/API |
| `npm run test:sop` | Test logika SOP |
| `npm run test:rules` | Test Firestore rules via emulator |
| `npm run emulators` | Jalankan Firebase emulators |
| `npm run tool:env` | Cek env wajib/opsional |
| `npm run tool:firebase` | Cek koneksi/ringkasan data Firebase |
| `npm run tool:push` / `tool:fcm` | Cek kesiapan Web Push/FCM |
| `npm run tool:notif-flow` | Cek wiring notifikasi end-to-end |
| `npm run tool:security` | Cek keamanan dasar (secret/ignore/rules) |
| `npm run tool:routes` | Cek konsistensi route/menu/page |
| `npm run tool:deadcode` | Cek dead code (heuristik) |
| `npm run tool:smoke-data` | Cek integritas data Firestore |
| `npm run tool:migrate` | Migrasi data Firestore antar project |
| `npm run tool:health` | Cek gabungan (env, security, notif, routes, deadcode) |

## Firebase & Data

- Sumber data utama: **Firebase Auth + Firestore**.
- Koleksi utama DAPuK:
  - `dapuk_users`
  - `dapuk_disposisi`
  - `dapuk_activities`
  - `dapuk_notifications`
  - `dapuk_surat_keluar`
  - `dapuk_templates`
  - `pushSubscriptions`
- Rules tersedia di `firestore.rules`.
- Seluruh lampiran (foto, bukti pelaporan, surat dasar PDF) disimpan di **Cloudinary**; Firebase Storage tidak digunakan.
- Migrasi antar project Firebase tersedia via `scripts/tools/migrate-firebase.mts`.

## Notifikasi (In-App + Web Push)

- **In-app**: notifikasi disimpan di Firestore (`dapuk_notifications`) dan ditampilkan realtime.
- **Push**: saat notifikasi dibuat, sistem mencoba mengirim push ke subscription user (best effort).
- **Service Worker** (`public/sw.js`) menangani push event, click, dan cache.
- Izin notifikasi diminta otomatis tepat setelah login berhasil. Pengguna tetap dapat mengaktifkan ulang atau menonaktifkan perangkat dari halaman Pengaturan.

### Cek cepat push
```bash
npm run tool:env
npm run tool:push
npm run tool:notif-flow
```

## Caching & Hemat Biaya

Aplikasi dioptimalkan untuk tetap responsif dengan biaya baca Firebase yang efisien:

- **Firestore IndexedDB persistence** (cache lokal, multi-tab) untuk mengurangi baca berulang.
- **Realtime listener** per koleksi (tanpa fetch awal duplikat).
- **Limit query** untuk data yang tumbuh (mis. aktivitas terbaru).
- **Timer lokal** untuk hitung status/tenggat (tidak melakukan polling baca Firestore).
- **Service Worker cache** untuk shell/aset dan **cache-first gambar Cloudinary**.
- Upload Cloudinary hanya saat aksi user (bukan polling).

## Deploy ke Vercel

Project sudah disiapkan untuk Vercel (`vercel.json`, `/api` serverless functions).

Langkah ringkas:
1. Import repository/project ke Vercel.
2. Framework: **Vite**.
3. Build command: `npm run build`, output: `dist`.
4. Isi semua environment variable (client + server).
5. Deploy Firestore rules/indexes sesuai kebutuhan.
6. Smoke test login, disposisi, notifikasi, dan push.


## Keamanan

- Jangan commit `.env`, service account JSON, atau file data sensitif.
- Gunakan `.gitignore` dan `.vercelignore` yang sudah disiapkan.
- Jalankan cek keamanan:

```bash
npm run tool:security
```

- Pastikan Firestore Rules sesuai role dan kebutuhan produksi.
- Gunakan HTTPS (Vercel otomatis HTTPS).

## Pengembang

Dikembangkan oleh:

- **Ahmad Basith, S.Tr.I.P**

## Lisensi

Proyek ini menggunakan lisensi **MIT**. Lihat file [`LICENSE`](LICENSE).
