# Referensi visual

## hero-desktop.png  (SUMBER KEBENARAN VISUAL)
Desain hero desktop 1536x1024. Hasil akhir harus cocok dengan gambar ini.

## motion/  (REFERENSI GERAK SAJA)
`source-scroll.mp4` adalah rekaman aslinya (15,7 dtk, 60fps, 1920x1080, ada chrome browser di atas ~110px dan taskbar di bawah ~50px).
Agent harus menganalisisnya sendiri, lihat bagian "Menganalisis video" di CLAUDE.md.
Frame t01 sampai t12 di bawah hanyalah cuplikan awal, bukan seluruh gerak.

Frame dari rekaman scroll situs studio lain (eloqwnt), 1920x920, sudah dipotong dari
chrome browser. Dipakai untuk meniru ritme dan teknik animasi.
JANGAN menyalin teks, logo, gambar, atau merek dari situ.

| File | Detik | Yang terlihat | Gerak yang ditiru |
|------|-------|---------------|-------------------|
| t01 | 0.3  | Hero gradasi biru gelap + grain | Latar bergerak pelan (canvas/WebGL), headline muncul per baris |
| t02 | 1.6  | Headline kapital besar, baris kedua memudar | Teks besar yang terisi/memudar mengikuti scroll |
| t03 | 3.0  | Latar biru ke abu terang | Warna latar halaman berganti halus saat scroll |
| t04 | 4.4  | Kartu putih di tengah, teks serif muncul | Kartu mengembang dari tengah, teks masuk di dalamnya |
| t05 | 5.8  | Kolase gambar + marquee logo | Marquee logo, kolase yang bergeser |
| t06 | 7.2  | Kartu proyek + angka | Kartu muncul bertahap, angka masuk |
| t07 | 8.6  | Latar hitam + mosaik kotak kecil | Mosaik tersusun saat discroll |
| t08 | 10.0 | Latar putih, label mengikuti kursor | Label/avatar mengikuti kursor |
| t09 | 11.4 | Judul besar kapital | Transisi hitam ke putih |
| t10 | 12.8 | Dua kartu pilihan (gelap & terang) | Kartu naik dengan jeda berurutan |
| t11 | 14.2 | Artikel 3 kolom | Gambar bergeser parallax |
| t12 | 15.3 | Footer hitam | Footer dengan tautan bertahap |

Catatan: isi kolom "Yang terlihat" dibaca dari frame; lihat gambarnya untuk memastikan.

## draft/  (BUKAN DESAIN FINAL)
Render dari build awal oleh AI di claude.ai. Dipakai hanya sebagai titik awal
tata letak, terutama draft-mobile-390.png karena desain mobile belum dibuat.
Ganti dengan desain mobile Anda bila sudah ada.
