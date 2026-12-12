# Kelvin.dev portfolio

Website portofolio satu halaman untuk Kelvin, software developer di Bandung.
Tujuan: calon klien paham dalam 5 detik apa yang dikerjakan, lalu klik "See my work".

## Sumber kebenaran
- Visual: `references/hero-desktop.png`. Cocokkan, jangan menafsir ulang.
- Gerak: `references/motion/` + `docs/motion-spec.md`. Hanya ritme dan teknik, tanpa menyalin konten.
- Teks: `content/copy.md`. Jangan mengarang teks, angka, atau nama klien.
- Aset: `assets/`. Jangan memakai gambar stok kecuali diminta.

## Stack (kunci)
Vite + vanilla TypeScript, GSAP + ScrollTrigger, Lenis. Three.js hanya untuk latar hero bila diminta.
Tanpa framework UI. CSS biasa dengan custom properties.

## Aturan kerja
1. Kerjakan SATU section per tugas. Mulai dari hero.
2. Setelah tiap perubahan visual: jalankan dev server, ambil screenshot Playwright di
   1536x1024 dan 390x844, bandingkan dengan referensi, perbaiki selisihnya. Maksimal 3 putaran per section.
3. Semua animasi wajib menghormati `prefers-reduced-motion` (tampilkan keadaan akhir tanpa gerak).
4. Animasi hanya `transform` dan `opacity`. Target 60fps. Tidak ada layout shift.
5. Mobile tidak boleh scroll horizontal. Sentuhan minimal 44px.
6. Teks, kontras, dan fokus keyboard memenuhi WCAG AA.

## Selesai berarti
- Screenshot desktop dan mobile cocok dengan referensi.
- Tidak ada error console.
- Lighthouse Performance >= 90, Accessibility >= 95.

## Token awal (ganti dengan nilai tepat bila ada)
Latar krem ~#F9F7F4, teks ~#16181A, hijau utama ~#1F4D3A, batu ~#DAD7CF.
Font: Inter (heading dan teks), JetBrains Mono (label), Source Serif 4 (hanya isi mockup).

## Menganalisis video gerak (kerjakan sendiri, jangan minta pengguna)
Screenshot tidak menunjukkan gerak, jadi pelajari `references/motion/source-scroll.mp4`:
1. Potong chrome browser: `crop=1920:920:0:110`.
2. Ekstrak frame rapat per momen penting, misalnya 10 fps untuk 1-2 detik di sekitar tiap perubahan
   (`ffmpeg -ss <mulai> -t 2 -i source-scroll.mp4 -vf "fps=10,crop=1920:920:0:110,scale=960:-1,tile=5x4" strip.jpg`).
   Gunakan contact sheet agar urutan gerak terbaca dalam satu gambar.
3. Dari deretan frame itu, tentukan per animasi: apa yang bergerak, arah, perkiraan durasi, easing yang mirip,
   dan pemicunya (load, scroll, kursor). Tulis hasilnya ke `docs/motion-spec.md`.
4. Pilih 4 sampai 6 animasi yang paling kuat dan paling cocok untuk portofolio developer. Jangan tiru semuanya.
   Jelaskan alasan pilihan dalam satu baris per animasi.
5. Setelah dibangun, rekam hasilnya dengan Playwright (video atau deretan screenshot saat scroll) dan bandingkan
   deretan frame-nya dengan referensi.
Tiru teknik dan ritme saja. Teks, merek, dan gambar di video itu milik studio lain.

## Konten yang belum ada
Untuk Work, Services, About, Notes, Contact: pakai placeholder yang jelas (contoh: "[Judul proyek]"), jangan
mengarang klien, angka, atau testimoni. Di akhir tugas, daftar apa saja yang masih perlu diisi pengguna.
