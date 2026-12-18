# Jadwal-In! Expo Version — Project Constitution

Repositori mandiri untuk **Jadwal-In! Versi Expo** (`expo.jadwalin.xyz`), versi demo ringkas 2–3 menit dari `Jadwal-In!` untuk exhibition/expo produk pembelajaran psikologi.

## Prinsip Utama
1. **Mandiri dari Repo Utama**: Tidak boleh bergantung pada `D:\JadwalIn` saat build/runtime. Deploy ke Cloudflare Pages `jadwalin-expo` (`expo.jadwalin.xyz`).
2. **Estetika School Utility & Student Notebook**: Pertahankan flat paper (`#FAF6EE`, `#F5EFE6`), tinta kopi (`#3D2614`), font tunggal `Plus Jakarta Sans`, stage tetap 16:9 (`1920×1080`), tanpa glassmorphism/blur, gradasi, atau scroll halaman.
3. **Anti-Mikro & Bebas Kode Internal**: Dilarang `text-[8px]`–`text-[11px]` pada komponen baru. Dilarang menampilkan kode internal (`TEK_nn`, `FAL_nn`, `CHR-nn`, `TSK-cctt`, `IST_nn`, `EVT_nn`) di UI pemain.
4. **In-Memory Run (Ramah Booth)**: `useGameStore` **tidak** menggunakan `persist` di `localStorage`. Setiap refresh atau klik Reset langsung kembali bersih ke `ExpoHomeScreen`. Hanya `useSettingsStore` yang disimpan di `localStorage` dengan key `jadwalin-expo-settings`.
5. **2 Bahasa (`id` + `en`)**: Semua teks UI baru wajib tersedia di `src/data/locales/ui_id.ts` dan `src/data/locales/ui_en.ts`. State internal tetap kanonik Indonesia.
6. **100% Deterministik**: Urutan kartu, reroll, draft, event, fallacy, dan istirahat dikendalikan oleh `src/data/expoConfig.ts` dan `src/engine/expoRun.ts` tanpa kocok acak.
7. **Framing Edukasi Jujur**: Modal *Tentang Jadwal-In!* menjelaskan bahwa game ini adalah media pengenalan teknik belajar, anti-prokrastinasi, dan *logical fallacy* dalam bentuk game — bukan klaim terapi atau solusi instan.
8. **Definition of Done**: `npm run build` (`tsc -b && vite build`) bersih dan `npm test -- --run` lulus.
