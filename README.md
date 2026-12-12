# Civic Pulse

Aplikasi React Native + Expo untuk **Civic Pulse & Community Disaster Management (SDG 11 — Kota & Pemukiman Berkelanjutan)**, mencakup pelaporan warga berbasis LBS, **Portal Admin & Command Center (RBAC)**, mitigasi bencana, manajemen state Zustand UDF, pengujian terautomasi (Unit & Integration Test), dan konfigurasi Standalone EAS Build Android APK.

## Fitur Utama

### Mode Warga
- **Arsitektur Zustand UDF (`src/store/useCivicStore.ts`)**: *Single Source of Truth* dengan *Precision Selectors* dan pembaruan *immutable* (bebas *Direct State Mutation*).
- **LBS & Peta Interaktif**: Peta `react-native-maps` (native) dan Leaflet (web) dengan marker kustom kategori Jalan, Banjir, dan Fasilitas, pelacakan GPS adaptif (`8m` / `20m` / `40m`), serta perhitungan jarak Haversine (`src/geo/haversine.ts`).
- **Pelaporan Warga & Dokumentasi Kamera**: Formulir validasi inline, lampiran foto dengan pratinjau layar penuh (lightbox), tampilan catatan tindak lanjut petugas pada detail laporan, dan penyimpanan terisolasi (*Scoped Storage*).
- **Pusat Siaga Bencana**: Filter peringatan dini (`Semua`, `Kritis`, `Waspada`, `Informasi`) tersinkronisasi langsung dengan Portal Admin dan pintasan panggilan darurat `112` / `113` via `Linking.openURL`.
- **Tema & Aksesibilitas**: Mode Terang/Gelap/Otomatis memenuhi kontras WCAG 2.1 AA, izin *Just-in-Time* dengan status dinamis (`Aktifkan` / `Telah Aktif`), dan sesi terenkripsi (`expo-secure-store`).
- **Sinkronisasi Realtime**: Pipeline RxJS (`realtimeReports$`) + WebSocket dengan validasi payload `isCivicReport` dan fallback lokal saat offline.

### Portal Admin & Command Center (RBAC)
- **Login Khusus Admin (`src/screens/AdminLoginScreen.tsx`)**: Dapat diakses dari tombol **"Masuk sebagai Admin / Petugas"** di halaman login utama, dilengkapi validasi peran (`loginAdmin`) yang menolak akun `warga` serta tombol isi otomatis akun admin demo.
- **Dashboard Operasional (`src/screens/AdminDashboardScreen.tsx`)**: Ringkasan KPI (Menunggu Verifikasi, Sedang Ditangani, Selesai, Peringatan Aktif), distribusi kategori laporan, aksi cepat, dan antrean prioritas.
- **Moderasi Laporan (`src/screens/AdminReportsScreen.tsx` & `src/components/AdminReportModerationModal.tsx`)**: Pencarian dan filter status/urgensi, ubah status laporan (`Menunggu Verifikasi` → `Sedang Ditangani` → `Selesai`), penyesuaian prioritas (`Rendah`/`Sedang`/`Tinggi`), catatan tindak lanjut petugas (`adminNote`), pratinjau foto layar penuh, dan penghapusan laporan spam/duplikat.
- **Kelola Peringatan Dini (`src/screens/AdminAlertsScreen.tsx`)**: Siarkan peringatan bencana baru (validasi inline), ubah level siaga (`Kritis`/`Waspada`/`Informasi`), dan cabut peringatan—langsung tersinkronisasi ke tab Siaga warga.
- **Peta Hotspot & Akun Admin**: Integrasi peta hotspot langsung menuju modal moderasi laporan, serta manajemen tema/izin/logout pada tab Akun.

## Akun Demo

- **Warga**: NIK `3273010101010001` · Kata Sandi `123456`
- **Admin / Petugas**: ID Admin `9900112233440001` · Kata Sandi `admin123`

## Menjalankan Aplikasi

1. Pasang Node.js LTS dan jalankan `npm install`.
2. Salin `.env.example` menjadi `.env` jika akan membuat development build atau APK Android, lalu isi `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (opsional: `EXPO_PUBLIC_CIVIC_REPORTS_WS_URL` untuk WebSocket).
3. Jalankan `npm run start` lalu buka melalui Expo Go, emulator, atau development build.
4. Jalankan `npm run typecheck` untuk memeriksa tipe TypeScript.

## Pengujian Terautomasi

Proyek ini menggunakan **Jest (`jest-expo`)** dan **React Native Testing Library (`@testing-library/react-native`)**:

```bash
# Menjalankan seluruh Unit Test & Integration Test
npm test

# Menjalankan pengujian lengkap dengan laporan cakupan kode (coverage)
npm run test:coverage

# Pemeriksaan tipe TypeScript
npm run typecheck
```

Cakupan pengujian:
- **Unit Test (`src/__tests__/unit/`)**:
  - `haversine.test.ts`: kalkulasi jarak spasial `haversineDistanceMeters` (identik, Bandung–Jakarta, simetri, antipodal) & `formatDistance`.
  - `reports.test.ts`: generator laporan demo `createDemoReports` & validasi payload `isCivicReport`.
  - `useCivicStore.test.ts`: state awal, *immutability* `upsertReport`, `updateReportModeration`, CRUD peringatan dini, `removeReport`, *Precision Selectors*, dan `resetStore`.
- **Integration Test (`src/__tests__/integration/`)**:
  - `AdminPortal.test.tsx`: validasi RBAC & login `AdminLoginScreen`, KPI & aksi cepat `AdminDashboardScreen`, pencarian/filter `AdminReportsScreen`, moderasi `AdminReportModerationModal`, dan siaran peringatan `AdminAlertsScreen`.
  - `BottomNavBar.test.tsx`: render tab, status aksesibilitas aktif, dan navigasi/CTA Lapor.
  - `AlertsScreen.test.tsx`: filter level peringatan, *empty state* + tombol reset, dan panggilan darurat `tel:112`.
  - `NewReportModal.test.tsx`: validasi inline, pratinjau lightbox foto, penyimpanan file, dan callback pembuatan laporan.
  - `VaultProfileScreen.test.tsx`: label izin dinamis (`Aktifkan` vs `Telah Aktif`), pergantian tema, dan logout.

## Standalone Build Android APK (Expo EAS)

Konfigurasi build tersedia di `eas.json` dengan profil `preview` (`android.buildType: "apk"`) dan `production`.

1. Pasang EAS CLI & masuk ke akun Expo:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Inisialisasi project ID EAS (hanya sekali pertama kali):
   ```bash
   eas build:configure
   ```
3. Jalankan build APK Android (Preview / Distribusi Internal):
   ```bash
   npm run build:android:preview
   ```
   *(Atau langsung `npx eas build --platform android --profile preview`)*

Setelah selesai, Expo EAS akan menghasilkan tautan unduhan berkas `.apk` yang dapat langsung dipasang pada perangkat Android fisik.

## Audit Etika Rekayasa (AIK)

- **Ikhlas:** fitur pelaporan, moderasi petugas, dan mitigasi diarahkan untuk kepentingan warga serta keselamatan lingkungan kota (SDG 11).
- **Itqan:** input divalidasi, payload WebSocket disaring, state dikelola *immutable* lewat Zustand UDF, dan diverifikasi oleh pengujian otomatis.
- **Amanah:** izin diminta *Just-in-Time*, data sensitif memakai `expo-secure-store` pada perangkat native, RBAC memisahkan akses warga & admin, dan API key dikelola lewat environment variable (`.env` tidak di-commit).
