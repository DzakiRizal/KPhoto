# KPhoto — Photobooth Online

KPhoto adalah aplikasi photobooth online berbasis web (Next.js App Router + TypeScript) untuk berfoto sendiri (**Mode 1 Orang**) maupun bersama teman secara live (**Mode 2 dan 4 Orang**) menggunakan room bertoken 6 karakter.

Seluruh pemrosesan gambar berjalan di browser. Pada mode multi-peserta, video dan foto dikirim langsung antar peserta melalui WebRTC (PeerJS). Tidak ada database dan tidak ada penyimpanan server untuk foto maupun frame.

## Fitur Utama

- **Mode 1 Orang (Solo)**: Studio lokal di `/room/solo` dengan kamera atau unggah foto, timer, filter, pilihan tata letak (`1×4`, `1×3`, `2×2`, `1×1`), pola bingkai, palet warna, catatan, dan unduh PNG.
- **Mode 2 & 4 Orang (Room Live)**: Layar terbagi (2 kolom atau grid `2×2`) dengan token 6 karakter, tombol salin token & bagikan tautan, filter per peserta, countdown tersinkron `3-2-1`, thumbnail tiap ronde, dan penggabungan hasil otomatis di semua perangkat.
- **Templat Bawaan & Frame PNG Custom**: Pilih dari 8 templat bawaan atau unggah frame PNG transparan (maks. 5 MB) dengan deteksi lubang otomatis (maks. 8 lubang) dan templat panduan yang bisa diunduh.
- **Ekspor PNG Tanpa Watermark**: Semua peserta mendapatkan file PNG identik yang siap diunduh.

## Cara Menjalankan di Lokal

Pastikan Node.js (disarankan v20+ / v26+) sudah terpasang:

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

> **Catatan kamera**: Browser mengizinkan akses kamera di `http://localhost` dan `https://`. Untuk menguji dari HP di jaringan lokal, gunakan tunnel HTTPS atau deploy preview.

### Perintah Verifikasi

```bash
npm run lint                       # Pemeriksaan ESLint
npm run build                      # TypeScript strict + production build
node --test tests/detectHoles.test.ts # Uji unit deteksi lubang frame PNG
```

## Variabel Lingkungan

Salin `.env.example` menjadi `.env.local` bila Anda ingin menambahkan server TURN:

```env
TURN_URL=
TURN_USERNAME=
TURN_CREDENTIAL=
```

> **Penting**: Jangan pernah memberi awalan `NEXT_PUBLIC_` pada variabel TURN agar kredensial tidak bocor ke bundle browser. Kredensial hanya dibaca di server melalui endpoint `GET /api/turn`.

## Cara Mengatur Server TURN

KPhoto memakai STUN publik (`stun:stun.l.google.com:19302`) secara bawaan. Pada sebagian jaringan seluler atau Wi-Fi kantor dengan NAT ketat (symmetric NAT), koneksi WebRTC peer-to-peer membutuhkan server **TURN** agar video dan data tetap tersambung:

1. Siapkan layanan TURN (misalnya [Metered Open Relay / TURN](https://www.metered.ca/tools/openrelay/), Cloudflare Calls TURN, atau instance `coturn` mandiri).
2. Ambil `TURN_URL` (contoh: `turn:your-turn-host.example:3478` atau `turns:your-turn-host.example:5349`), `TURN_USERNAME`, dan `TURN_CREDENTIAL`.
3. Masukkan ketiga nilai tersebut ke `.env.local` (lokal) atau Environment Variables di dashboard hosting (produksi).

## Cara Deploy ke Vercel

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Impor proyek di [Vercel](https://vercel.com/new) (framework terdeteksi otomatis sebagai **Next.js**).
3. *(Opsional)* Tambahkan `TURN_URL`, `TURN_USERNAME`, dan `TURN_CREDENTIAL` di menu **Settings → Environment Variables**.
4. Klik **Deploy**. Setelah selesai, aplikasi berjalan di HTTPS sehingga akses kamera di desktop dan HP langsung berfungsi.
