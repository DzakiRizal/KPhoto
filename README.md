# KPhoto — Photobooth Online

KPhoto adalah aplikasi photobooth online berbasis web (Next.js App Router + TypeScript) untuk berfoto sendiri (**Mode 1 Orang**) maupun bersama teman secara live (**Mode 2 dan 4 Orang**) menggunakan room bertoken 6 karakter.

Seluruh pemrosesan gambar berjalan di browser. Pada mode multi-peserta, video dan foto dikirim langsung antar peserta melalui WebRTC (PeerJS). Tidak ada database dan tidak ada penyimpanan server untuk foto maupun frame.

## Fitur Utama

- **Mode 1 Orang (Solo)**: Studio lokal di `/room/solo` dengan kamera atau unggah foto, timer, filter, pilihan tata letak (`1×4`, `1×3`, `2×2`, `1×1`), pola bingkai, palet warna, catatan, dan unduh PNG.
- **Mode 2 & 4 Orang (Room Live)**: Layar terbagi (2 kolom atau grid `2×2`) dengan token 6 karakter, tombol salin token & bagikan tautan, filter per peserta, countdown tersinkron `3-2-1`, thumbnail tiap ronde, dan penggabungan hasil otomatis di semua perangkat.
- **Templat Bawaan & Frame PNG Custom**: Pilih dari 8 templat bawaan atau unggah frame PNG transparan (maks. 5 MB) dengan deteksi lubang otomatis (maks. 8 lubang) dan templat panduan yang bisa diunduh.
- **Ekspor PNG Tanpa Watermark**: Semua peserta mendapatkan file PNG identik yang siap diunduh.
