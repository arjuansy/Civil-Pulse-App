# Civic Pulse

Prototipe React Native untuk Milestone Minggu 9: inisialisasi LBS, peta interaktif, dan komputasi jarak.

## Fitur milestone

- Peta `react-native-maps` dengan marker kustom untuk kategori laporan jalan, banjir, dan fasilitas umum.
- Pelacakan lokasi foreground menggunakan `expo-location`, dengan permintaan izin saat pengguna menekan tombol lokasi.
- Hook `useLocationTracking` menyesuaikan `distanceInterval`: 8 m saat berjalan/lambat, 20 m saat bergerak sedang, dan 40 m saat bergerak cepat.
- Jarak garis lurus antara pengguna dan laporan dihitung memakai Haversine.
- Laporan pada aplikasi ini adalah titik contoh yang diposisikan di sekitar pusat peta/lokasi untuk keperluan demonstrasi, bukan laporan warga dari server.
- Pencarian laporan memakai pipeline RxJS (`debounceTime`, `distinctUntilChanged`, dan `switchMap`) serta filter kategori.
- Pembaruan laporan dapat diterima/dikirim melalui WebSocket yang dikonfigurasi, dengan indikator koneksi dan mode demo lokal saat endpoint tidak tersedia.
- Tampilan beranda menyesuaikan lebar/rotasi layar, menjaga input pencarian saat keyboard terbuka, dan menampilkan skeleton serta animasi Reanimated.
- `SafeAreaProvider` membungkus aplikasi agar inset area aman tersedia di semua layar.
- Audit minggu 13 menstabilkan props beranda dan memo statistik, menampilkan kegagalan lokasi/penyimpanan, dan memastikan kegagalan baca direktori tidak disamarkan sebagai daftar kosong.

## Menjalankan aplikasi

1. Pasang Node.js LTS dan jalankan `npm install`.
2. Salin `.env.example` menjadi `.env` jika akan membuat development build atau APK Android, lalu isi API key Google Maps. Isi `EXPO_PUBLIC_CIVIC_REPORTS_WS_URL` jika memiliki endpoint WebSocket laporan; bila kosong, aplikasi menggunakan mode demo lokal.
3. Jalankan `npm run start` dan buka aplikasi menggunakan perangkat/emulator melalui Expo Go atau development build.
4. Jalankan `npm run typecheck` untuk memeriksa tipe TypeScript.

Profiling performa perlu dilakukan pada perangkat fisik atau emulator dalam build development/release. Target animasi adalah frame di bawah 16 ms (60 FPS); web export dan typecheck tidak mengukur performa frame perangkat.

## Audit Etika Rekayasa (AIK)

- **Ikhlas:** fitur pelaporan dan mitigasi diarahkan untuk kepentingan warga serta keselamatan lingkungan kota.
- **Itqan:** input laporan divalidasi, kegagalan operasi ditampilkan, dan subscription/animasi dibersihkan saat komponen ditutup.
- **Amanah:** izin diminta saat diperlukan, data sensitif memakai SecureStore pada perangkat, dan UI web menjelaskan bahwa penyimpanannya hanya sementara.

Catatan: target 16 ms belum diukur pada perangkat; lakukan profiling pada build development/release sebelum menyatakan capaian 60 FPS.

Izin lokasi hanya diminta setelah tombol lokasi digunakan. Pelacakan berhenti saat tombol yang sama ditekan kembali atau layar ditutup.

### Protokol WebSocket laporan

Server dapat mengirim objek `CivicReport` langsung atau sebagai `{ "report": CivicReport }`. Laporan baru yang dibuat di aplikasi dikirim sebagai `{ "type": "report.upsert", "report": CivicReport }`. Data masuk divalidasi sebelum dimasukkan ke daftar. Saat perangkat offline, daftar yang sudah aktif tetap dapat dilihat dan diperbarui secara lokal; konfigurasi WebSocket tidak wajib untuk menjalankan demo.

### Penyimpanan di web

Web tidak menyediakan Android Keystore/iOS Keychain atau sandbox `documentDirectory` native. Mode web memakai penyimpanan memori sementara agar demo tetap berjalan; sesi dan berkas hilang saat halaman dimuat ulang, dan kredensial nyata tidak boleh digunakan. Di Android/iOS, penyimpanan tetap menggunakan SecureStore dan FileSystem native.

## Google Maps untuk Android

Expo Go menyediakan konfigurasi peta untuk pengembangan. Untuk development build atau APK sendiri, buat API key Google Maps Android yang dibatasi sesuai application ID `com.civicpulse.app`, lalu atur environment variable `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` sebelum menjalankan perintah Expo. Jangan commit API key; batasi key menurut aplikasi dan API di Google Cloud Console.
