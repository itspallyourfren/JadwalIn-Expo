# SPEC — Jadwal-In! Expo Version (`expo.jadwalin.xyz`)

## 1. Tujuan & Batasan
- **Tujuan**: Memberikan pengalaman demo **2–3 menit** yang autentik, ringan, dan ramah non-gamer untuk pengunjung booth expo, lalu mengarahkan yang penasaran ke versi penuh di `https://jadwalin.xyz`.
- **Karakter**: `CHR-01` **Raden** (Reguler · *Social Butterfly*), `CHR-02` **Nirmala** (Reguler · *Midnight Muse*), `CHR-07` **Bhumi** (Mahir · *Adaptive Mind*).
- **Durasi**: **2 hari / 8 babak** (Pagi–Siang–Sore–Malam × 2).
- **Tugas**: **2 tugas** langsung terpasang di meja (`1 Kecil` + `1 Sedang`), angka target identik untuk ketiga karakter, nama & mata kuliah disesuaikan per karakter.
- **Out-of-Scope**: Kuliah/absen, deck thinning, dialog VN prolog/chapter, optional tasks, arsip run, achievement, Warta Kartu, MAPS-15, kode pelatihan, 4 locale tambahan (`en-slang`, `zh`, `ja`, `es-MX`), dan Game Over keras.

## 2. Alur Layar
`ExpoHomeScreen` → `CharacterSelectScreen` (3 karakter) → `CharacterBriefingScreen` → `GameplayScreen` (+ `ExpoSpotlightTour` 4 langkah, + `AboutJadwalInModal` via side dock) → `ExpoResultScreen` (Predikat 3 tingkat, skor ringkas, daftar teknik yang dipakai, galeri 4 slide, QR `https://jadwalin.xyz`).

## 3. Mekanik Terkurasi (Fixed Queue Adaptif)
- **Event Kampus**: 1× `EVT_05` (*Kafe Hits Hore vs Pertapaan Kos*) setelah Hari 1 Siang.
- **Logical Fallacy**: 1× disisipkan saat Hari 1 Malam (Raden: `FAL_03` *Survivorship Bias*, Nirmala: `FAL_05` *False Dilemma*, Bhumi: `FAL_01` *Ad Hominem*).
- **Card Draft**: 1× setelah Tugas 1 dikumpulkan (`TEK_15` *Feynman Technique*, `TEK_06` *Rule of 85*, `TEK_10` *Pareto Principle*).
- **Istirahat**: Menarik dari `restQueue` terkurasi (menghindari *Doomscrolling*). Raden mendapat *Nongkrong* pertama agar *Social Butterfly* terasa.
