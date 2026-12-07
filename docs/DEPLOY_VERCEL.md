# Deploy DAPuK ke Vercel

## 1. Persiapan
- Pastikan project Firebase sudah aktif (Auth + Firestore + Storage sesuai kebutuhan).
- Pastikan Cloudinary preset unsigned sudah ada (untuk bukti foto).
- Pastikan VAPID key pair sudah dibuat untuk Web Push.

## 2. Import Project ke Vercel
- Framework: **Vite**
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

File `vercel.json` sudah disiapkan (SPA rewrite + header SW/manifest).

## 3. Environment Variables (Vercel Project Settings)
Set semua env berikut:

### Client (Vite)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (opsional)
- `VITE_APP_AUTH_MODE=firebase`
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`
- `VITE_VAPID_PUBLIC_KEY`

### Server (Vercel Functions / API) — JANGAN prefix VITE_
- `FIREBASE_SERVICE_ACCOUNT` (JSON service account 1 baris atau base64 JSON)
- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (contoh: `mailto:admin@ponorogo.go.id`)

> Catatan: `VITE_VAPID_PUBLIC_KEY` dan `VAPID_PUBLIC_KEY` harus pasangan yang sama dengan `VAPID_PRIVATE_KEY`.

## 4. Firebase Rules / Index
Deploy rules sesuai kebutuhan production:
- `firestore.rules`
- `storage.dapuk.rules` (atau rules storage yang dipakai)
- `firestore.indexes.json`

## 5. Setelah Deploy (Smoke Test)
1. Login sebagai Admin/Pimpinan/PIC.
2. Cek dashboard memuat data real (tanpa mode demo).
3. Buat disposisi (Pimpinan/Admin) dan pastikan notifikasi masuk.
4. Buka `/pengaturan` lalu klik **Aktifkan Notifikasi** dan **Tes Push**.
5. Pastikan service worker aktif (`/sw.js`) dan izin notifikasi browser diberikan.
6. Cek `/status-sistem` dan `/diagnostik-notifikasi`.

## 6. Catatan Keamanan
- Jangan commit `.env`, `.env.local`, service account JSON, atau file Excel akun.
- Gunakan `npm run tool:security` sebelum deploy.
- Rotasi secret jika pernah terekspos.

## 7. Perintah cek lokal
```bash
npm run lint
npm run typecheck:server
npm run test:sop
npm run tool:security
npm run tool:notif-flow
npm run build
```
