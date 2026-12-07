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

### Pimpinan
- Membuat disposisi.
- Memilih PIC.
- Melihat overview/statistik keseluruhan.
- (Secara sistem, disposisi dari Pimpinan masuk ke alur Admin).

### Admin
- Input/verifikasi disposisi Pimpinan.
- Memilih/menetapkan PIC.
- Mengisi arahan.
- Menetapkan tenggat waktu.
- Melihat overview/statistik keseluruhan.
- Mengelola pengguna/data operasional.

### PIC
- Mengubah status tindak lanjut.
- Mengisi progress (%).
- Mengisi kendala (jika ada hambatan).
- Mengisi laporan dengan upload bukti hasil kerja (untuk menyelesaikan disposisi).
- Melihat statistik akun sendiri (data disposisi miliknya).

## Alur SOP DAPuK

1. **Pimpinan** login ke DAPuK dan membuat disposisi tugas prioritas serta memilih PIC (diteruskan ke Admin secara sistem).
2. **Admin** memverifikasi disposisi, menetapkan PIC pelaksana, mengisi arahan teknis, dan menetapkan tenggat waktu.
3. **PIC** menerima disposisi, memproses tindak lanjut, memperbarui progress/kendala, lalu mengunggah bukti pelaporan saat selesai.
4. **Sistem** memperbarui status secara otomatis:
   - Selesai Tepat Waktu
   - Selesai Melebihi Waktu
   - Belum Selesai (lewat tenggat)
5. **Pimpinan/Admin** memantau rekap kinerja dan statistik keseluruhan; PIC memantau statistik miliknya.

## Statistik Kinerja

Statistik yang dipantau (keseluruhan dan per PIC):

- **Jumlah Disposisi**
- **Tertindaklanjuti**
- **Tidak Tertindaklanjuti**
- **TL Tepat Waktu**
- **TL Melebihi Waktu**

## Tech Stack

### Frontend
- **React 18** + **TypeScript**
- **Vite 5** (build tool/dev server)
- **React Router DOM 7** (routing SPA)
- **Tailwind CSS 3** + `tailwindcss-animate`
- **Radix UI** (primitif aksesibel: dialog, select, toast, dropdown, dll.)
- **Lucide React** (ikon)
- **Recharts** (grafik dashboard/laporan)
- **TanStack React Query** (provider/query utilities)
- **React Hook Form + Zod + @hookform/resolvers** (form/validasi)
- **date-fns / react-day-picker** (tanggal)
- **Sonner** (toast/notification UI)
- **class-variance-authority, clsx, tailwind-merge** (utility styling)

### Backend / Service
- **Firebase Auth** (autentikasi)
- **Cloud Firestore** (database real-time)
- **Firebase Storage** (dokumen/lampiran)
- **Firebase Admin SDK** (server-side verifikasi/admin user/push)
- **Cloudinary** (upload gambar/avatar/bukti foto)
- **Web Push (VAPID)** + Service Worker (notifikasi push)
- **Vercel Serverless Functions** (`/api`) untuk endpoint push/user admin

### Dokumen/Utilitas
- **pdfjs-dist** (preview PDF)
- **docx-preview / docxtemplater / pizzip** (dokumen DOCX)
- **qrcode** (QR code)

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
├── docs/
│   └── DEPLOY_VERCEL.md          # Panduan deploy Vercel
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
- Project **Firebase** (Auth + Firestore + Storage)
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
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (opsional)
- `VITE_APP_AUTH_MODE=firebase`

### Cloudinary (public)
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

> Jangan pernah menaruh `CLOUDINARY_API_SECRET` dengan prefix `VITE_`.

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
| `npm run test:rules` | Test Firestore/Storage rules via emulator |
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
- Rules tersedia di `firestore.rules` dan `storage.dapuk.rules`.
- Migrasi antar project Firebase tersedia via `scripts/tools/migrate-firebase.mts`.

## Notifikasi (In-App + Web Push)

- **In-app**: notifikasi disimpan di Firestore (`dapuk_notifications`) dan ditampilkan realtime.
- **Push**: saat notifikasi dibuat, sistem mencoba mengirim push ke subscription user (best effort).
- **Service Worker** (`public/sw.js`) menangani push event, click, dan cache.
- Pengguna perlu mengaktifkan izin notifikasi di perangkat/browser.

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
- Upload Cloudinary/Storage hanya saat aksi user (bukan polling).

## Deploy ke Vercel

Project sudah disiapkan untuk Vercel (`vercel.json`, `/api` serverless functions).

Langkah ringkas:
1. Import repository/project ke Vercel.
2. Framework: **Vite**.
3. Build command: `npm run build`, output: `dist`.
4. Isi semua environment variable (client + server).
5. Deploy rules Firebase/Storage sesuai kebutuhan.
6. Smoke test login, disposisi, notifikasi, dan push.

Panduan detail: lihat [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md).

## Keamanan

- Jangan commit `.env`, service account JSON, atau file data sensitif.
- Gunakan `.gitignore` dan `.vercelignore` yang sudah disiapkan.
- Jalankan cek keamanan:

```bash
npm run tool:security
```

- Pastikan Firestore/Storage Rules sesuai role dan kebutuhan produksi.
- Gunakan HTTPS (Vercel otomatis HTTPS).

## Lisensi

Proyek ini menggunakan lisensi **MIT**. Lihat file [`LICENSE`](LICENSE).
