export type StripLayout = '1x4' | '1x3' | '2x2' | '1x1';
export type FilterId = 'original' | 'warm' | 'mono' | 'retro';
export type PatternId = 'solid' | 'dots' | 'stripes' | 'grid';

export interface StripTemplate {
  id: string;
  name: string;
  category: 'Klasik' | 'Editorial' | 'Acara' | 'Film';
  layout: StripLayout;
  frameBg: string;
  frameText: string;
  pattern: PatternId;
  filter: FilterId;
  caption: string;
  accentDot: string;
  description: string;
}

export const LAYOUT_OPTIONS: { id: StripLayout; label: string; count: number; hint: string }[] = [
  { id: '1x4', label: '1 × 4', count: 4, hint: 'Strip 4 potret klasik' },
  { id: '1x3', label: '1 × 3', count: 3, hint: 'Strip 3 potret ringkas' },
  { id: '2x2', label: '2 × 2', count: 4, hint: 'Grid 4 kotak' },
  { id: '1x1', label: '1 × 1', count: 1, hint: 'Bingkai tunggal' },
];

export const FILTER_OPTIONS: { id: FilterId; label: string; cssFilter: string }[] = [
  { id: 'original', label: 'Original', cssFilter: 'none' },
  { id: 'warm', label: 'Hangat', cssFilter: 'sepia(0.22) saturate(1.18) brightness(1.03)' },
  { id: 'mono', label: 'Monokrom', cssFilter: 'grayscale(1) contrast(1.12)' },
  { id: 'retro', label: 'Retro Film', cssFilter: 'sepia(0.38) contrast(1.08) brightness(0.97)' },
];

export const PATTERN_OPTIONS: { id: PatternId; label: string }[] = [
  { id: 'solid', label: 'Polos' },
  { id: 'dots', label: 'Polka' },
  { id: 'stripes', label: 'Garis' },
  { id: 'grid', label: 'Kotak' },
];

export const FRAME_PALETTES: { id: string; label: string; bg: string; text: string }[] = [
  { id: 'ivory', label: 'Krem Kertas', bg: '#FFFFFF', text: '#1C1917' },
  { id: 'espresso', label: 'Arang Gelap', bg: '#1C1917', text: '#FAF7F2' },
  { id: 'terracotta', label: 'Terakota', bg: '#BD3F2E', text: '#FFFFFF' },
  { id: 'forest', label: 'Hijau Sage', bg: '#1F4E46', text: '#FAF7F2' },
  { id: 'butter', label: 'Kuning Mentega', bg: '#F3D27A', text: '#1C1917' },
  { id: 'linen', label: 'Kraft Hangat', bg: '#EFE7DA', text: '#1C1917' },
];

export const STRIP_TEMPLATES: StripTemplate[] = [
  {
    id: 'krem-klasik',
    name: 'Krem Klasik',
    category: 'Klasik',
    layout: '1x4',
    frameBg: '#FFFFFF',
    frameText: '#1C1917',
    pattern: 'solid',
    filter: 'original',
    caption: 'KPhoto · Momen Hari Ini',
    accentDot: '#BD3F2E',
    description: 'Bingkai putih bersih dengan jarak proporsional untuk 4 pose berurutan.',
  },
  {
    id: 'darkroom-arang',
    name: 'Darkroom Arang',
    category: 'Film',
    layout: '1x4',
    frameBg: '#1C1917',
    frameText: '#FAF7F2',
    pattern: 'solid',
    filter: 'mono',
    caption: 'KPhoto · Monokrom',
    accentDot: '#F3D27A',
    description: 'Kontras gelap ala kamar gelap analog dengan filter hitam-putih tajam.',
  },
  {
    id: 'terakota-hangat',
    name: 'Terakota Hangat',
    category: 'Editorial',
    layout: '2x2',
    frameBg: '#BD3F2E',
    frameText: '#FFFFFF',
    pattern: 'dots',
    filter: 'warm',
    caption: 'KPhoto · Akhir Pekan',
    accentDot: '#F3D27A',
    description: 'Grid 2×2 bernuansa hangat dengan aksen bintik halus di tepi bingkai.',
  },
  {
    id: 'hutan-sage',
    name: 'Hutan Sage',
    category: 'Editorial',
    layout: '1x3',
    frameBg: '#1F4E46',
    frameText: '#FAF7F2',
    pattern: 'stripes',
    filter: 'retro',
    caption: 'KPhoto · Ruang Tenang',
    accentDot: '#F3D27A',
    description: 'Strip tiga frame dengan warna hijau gelap dan sentuhan film retro.',
  },
  {
    id: 'mentega-cerah',
    name: 'Mentega Cerah',
    category: 'Acara',
    layout: '2x2',
    frameBg: '#F3D27A',
    frameText: '#1C1917',
    pattern: 'grid',
    filter: 'warm',
    caption: 'KPhoto · Kumpul Bareng',
    accentDot: '#BD3F2E',
    description: 'Nuansa kuning mentega yang ceria dengan pola kotak tipis untuk foto grup.',
  },
  {
    id: 'kraft-tunggal',
    name: 'Kraft Tunggal',
    category: 'Klasik',
    layout: '1x1',
    frameBg: '#EFE7DA',
    frameText: '#1C1917',
    pattern: 'solid',
    filter: 'retro',
    caption: 'KPhoto · Satu Potret',
    accentDot: '#1F4E46',
    description: 'Satu potret utama dengan margin bawah luas untuk catatan singkat.',
  },
  {
    id: 'garis-studio',
    name: 'Garis Studio',
    category: 'Editorial',
    layout: '1x4',
    frameBg: '#FFFFFF',
    frameText: '#1C1917',
    pattern: 'stripes',
    filter: 'warm',
    caption: 'KPhoto · Edisi Studio',
    accentDot: '#1F4E46',
    description: 'Strip empat foto dengan garis tipis vertikal yang rapi.',
  },
  {
    id: 'acara-malam',
    name: 'Malam Perayaan',
    category: 'Acara',
    layout: '1x3',
    frameBg: '#1C1917',
    frameText: '#FAF7F2',
    pattern: 'dots',
    filter: 'original',
    caption: 'KPhoto · Pesta & Acara',
    accentDot: '#BD3F2E',
    description: 'Bingkai gelap dengan bintik lembut untuk acara malam atau ulang tahun.',
  },
];

export const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'Apakah foto dan frame saya dikirim ke server KPhoto?',
    a: 'Tidak. Pada mode 1 orang, seluruh pemrosesan berjalan lokal di browser Anda. Pada mode 2 dan 4 orang, video dan hasil foto dikirim langsung antar peserta lewat koneksi WebRTC (peer-to-peer) di browser—tidak ada database dan tidak ada penyimpanan server untuk foto maupun frame.',
  },
  {
    q: 'Bagaimana cara berfoto bersama teman di KPhoto?',
    a: 'Tekan Buat Room, pilih mode 2 atau 4 orang, lalu bagikan token 6 karakter atau tautan room ke teman Anda. Teman dapat menekan Gabung Room dan memasukkan token tersebut untuk terhubung secara live.',
  },
  {
    q: 'Bisakah saya memakai frame PNG buatan sendiri?',
    a: 'Bisa. Pada halaman Buat Room untuk mode 2 atau 4 orang, pilih tab Frame PNG Custom lalu unggah file PNG transparan (maksimal 5 MB). KPhoto akan mendeteksi area lubang transparan secara otomatis (maksimal 8 lubang).',
  },
  {
    q: 'Bagaimana jika perangkat saya tidak punya webcam atau izin kamera ditolak?',
    a: 'Untuk mode 1 orang, Anda tetap bisa mengisi strip dengan tombol Unggah Foto dari galeri HP atau komputer. Untuk mode room 2 atau 4 orang, setiap peserta memerlukan akses kamera aktif.',
  },
  {
    q: 'Format file apa yang dihasilkan saat mengunduh?',
    a: 'Hasil akhir diunduh sebagai file gambar PNG beresolusi bersih tanpa watermark, siap langsung dibagikan atau dicetak.',
  },
  {
    q: 'Apakah perlu membuat akun untuk menggunakan KPhoto?',
    a: 'Tidak perlu. Anda bisa langsung membuat room atau bergabung dengan token tanpa login.',
  },
];
