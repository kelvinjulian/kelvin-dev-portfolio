# Motion Specification — Kelvin.dev

Sumber analisis: `references/motion/source-scroll.mp4` (15.7s, 60fps, diekstrak 10fps per 2 detik melalui `ffmpeg` contact sheets `strip_0s.jpg` s/d `strip_14s.jpg`).
Aturan teknis: hanya menganimasikan `transform` dan `opacity` (serta `stroke-dashoffset` pada SVG dekoratif), target 60fps, tanpa layout shift, dan menghormati `prefers-reduced-motion` (langsung tampil pada kondisi akhir).

---

## 1. Hasil Analisis Video Referensi (`source-scroll.mp4`)

| Timestamp | Elemen & Gerak | Arah | Perkiraan Durasi | Easing | Pemicu |
|-----------|----------------|------|------------------|--------|--------|
| 0.0s – 1.4s | Latar hero bergeser pelan, teks & CTA sudah mapan | Ambient / subtle drift | Loop kontinu | `sine.inOut` | Load / idle |
| 1.4s – 1.9s | Navbar desktop menyusut: link tengah memudar, tombol menu kompak masuk | Fade + `translateY(-6px -> 0)` | 0.35s | `power2.out` | Scroll melewati hero |
| 1.5s – 2.7s | Teks display kapital besar terisi per kata dari redup ke solid | Opacity `0.15 -> 1` | Scrubbed (scroll) | `none` (linear scrub) | ScrollTrigger scrub |
| 2.2s – 3.8s | Latar belakang halaman bertransisi mulus antar nuansa warna | Background/theme shift | Scrubbed (scroll) | `power1.inOut` | ScrollTrigger section |
| 3.7s – 5.2s | Kartu putih di tengah menyusut (`scale 1 -> 0.55`) sambil membuka grid bento di belakangnya | Scale down + fade | Scrubbed (scroll) | `power2.inOut` | ScrollTrigger pin/scrub |
| 4.8s – 5.9s | Kolom grid layanan bergerak dengan kecepatan vertikal berbeda | `translateY` parallax | Scrubbed (scroll) | `none` | ScrollTrigger scrub |
| 6.0s – 7.2s | Kartu proyek 2 kolom naik bertahap dengan stagger dan metrik tebal | `translateY(48px -> 0)` + opacity | 0.75s, stagger 0.12s | `power3.out` | ScrollTrigger enter |
| 8.0s – 9.3s | Bagian gelap: grid mosaik kotak menyala bertahap membentuk pola visual | Staggered `opacity` + `scale(0.92 -> 1)` | 0.8s, random stagger | `power2.out` | ScrollTrigger enter |
| 10.0s – 10.7s | Elemen orbital & badge mengapung merespons kursor | `translate(x, y)` mikro | 0.35s lag | `power2.out` | Pointer move + ambient |
| 10.8s – 11.8s | Dua kartu kontras (gelap & terang) naik dengan sedikit tilt yang melurus | `translateY(50px -> 0)` + `rotate(±1.5deg -> 0)` | 0.85s, stagger 0.14s | `power3.out` | ScrollTrigger enter |
| 12.2s – 13.4s | Kartu artikel 3 kolom: gambar di dalam frame bergeser parallax vertikal | `translateY(-8% -> 8%)` | Scrubbed (scroll) | `none` | ScrollTrigger scrub |
| 13.8s – 15.5s | Footer gelap muncul; kolom tautan masuk berurutan dari atas ke bawah | `translateY(16px -> 0)` + opacity | 0.55s, stagger 0.04s | `power2.out` | ScrollTrigger enter |

---

## 2. 5 Animasi Pilihan untuk Portofolio Kelvin.dev (beserta alasan)

1. **Scrubbed Display Word-Fill** (dari 1.5s–2.7s): Teks pernyataan besar terisi kata demi kata mengikuti scroll (`opacity: 0.16 -> 1`).
   - *Alasan:* Memberi ritme baca editorial yang kuat untuk menyampaikan positioning developer tanpa menambah beban layout atau JS berat.
2. **Center Focus Expand / Reveal + Column Parallax** (dari 3.7s–5.9s): Fokus visual menyusut/terbuka halus saat masuk ke grid layanan dengan parallax antar-kolom.
   - *Alasan:* Menciptakan transisi dramatis dari hero ke daftar kapabilitas/proyek sambil menjaga hierarki visual tetap rapi.
3. **Staggered Project Card Rise + Tilt Resolve** (dari 6.0s–7.2s & 10.8s–11.8s): Kartu proyek dan paket layanan naik bertahap dengan sedikit koreksi sudut (`rotate` -> `0deg`).
   - *Alasan:* Membuat kartu studi kasus dan layanan terasa taktil seperti perangkat fisik di hero tanpa mengganggu keterbacaan metrik.
4. **Dark Contrast Section + Matrix Tile Cascade** (dari 8.0s–9.3s): Seksi About/Approach masuk dengan latar hijau-gelap pekat dan kisi-kisi modul yang menyala berurutan.
   - *Alasan:* Memecah ritme krem terang dengan kontras teknis yang merepresentasikan cara berpikir sistem seorang software engineer.
5. **Magnetic CTA & Cursor-Reactive Orbital Tags + Staggered Dark Footer** (dari 10.0s & 13.8s–15.5s): Tombol lingkaran & badge merespons kursor secara halus, ditutup oleh footer gelap dengan link bertahap.
   - *Alasan:* Memberikan umpan balik interaktif presisi di titik konversi utama ("See My Work" dan Contact) sehingga portofolio terasa hidup dan terkurasi.

---

## 3. Spesifikasi Detail Implementasi

### A. Hero (Load)
- **Pemicu:** Halaman selesai dimuat (`DOMContentLoaded` + fonts ready).
- **Navbar & Rail:** Fade + `translateY(-10px -> 0)`, durasi `0.6s`, `power3.out`.
- **Eyebrow & Headline:** Tiap baris naik `100%` dari bawah dalam overflow mask (`translateY(105%) -> 0`), jeda `0.08s` antar baris, durasi `0.85s`, `power4.out`.
- **Kata *"use"*:** Miring hijau, muncul pada baris terakhir dengan aksen halus (`scale(0.96) -> 1`, `0.6s`, `back.out(1.4)`).
- **Lead & CTA:** Naik `22px` + fade (`0.7s`, `power3.out`, delay `0.35s`).
- **Mockup 4 Perangkat:** Masuk berurutan (laptop Arga Tani, ponsel Flutter, tablet MyFinance, laptop Aquatic Meet), naik `36px` + fade, jeda `0.09s`, durasi `0.95s`, `expo.out`.
- **Garis & Lingkaran Dekoratif SVG:** Digambar bertahap via `stroke-dashoffset` (`1.3s`, `power2.inOut`), titik node pop-in (`scale(0 -> 1)`, `0.4s`, `back.out(1.8)`).

### B. Hero (Scroll & Cursor)
- **Parallax 4 Perangkat (Scroll Scrub):** Kecepatan berbeda via `translateY`: Laptop 1 (`-18px`), Ponsel (`-38px`), Tablet (`-26px`), Laptop 2 (`-44px`), bentuk batu & hijau (`-12px`).
- **Angka Statistik (Bar Bawah):** Menghitung naik dari `0` ke target (`12+`, `8+`, `2+`) selama `1.1s`, `power2.out`, terpicu sekali saat bar statistik terlihat.
- **Magnetic Circle Button ("SEE MY WORK"):** Mengikuti posisi kursor di dalam area tombol dengan redaman max `±12px` (`duration: 0.3s`, `power2.out`), kembali ke pusat saat `mouseleave` (`0.5s`, `elastic.out(1, 0.4)`).
- **Active Section Rail ("01 OF 04"):** Angka dan dot pada rail kiri diperbarui otomatis sesuai section yang aktif saat scroll.

### C. Antar-Section (Scroll)
- **Statement Banner (antara Hero & Work):** Teks kapital besar terisi per kata mengikuti scroll (`scrub: 0.6`).
- **Work Section:** Kartu studi kasus naik berurutan (`y: 42 -> 0`, `opacity: 0 -> 1`, `stagger: 0.12s`, `power3.out`), pratinjau visual memiliki subtle inner parallax (`yPercent: -6 -> 6`).
- **Services Section:** Dua kartu kontras (gelap & terang) masuk dari bawah dengan koreksi rotasi (`rotate: ±1.4deg -> 0`, `y: 48 -> 0`, `0.8s`, `power3.out`), diikuti baris kapabilitas yang bergerak berlawanan arah secara halus.
- **About / Engineering Approach (Dark Section):** Latar gelap kontras `#111614` dengan grid modul teknis (36 ubin kecil) yang menyala bergelombang (`stagger: { amount: 0.6, from: "start" }`) plus floating capability pills yang merespons posisi pointer.
- **Notes (Artikel):** 3 kartu artikel dengan inner thumbnail parallax (`yPercent: -8 -> 8`, `scrub: true`) dan stagger reveal.
- **Contact & Footer (Dark Section):** Tautan kontak dan kolom footer muncul bertahap (`y: 16 -> 0`, `opacity: 0 -> 1`, `stagger: 0.04s`).
