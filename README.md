# PENGEMBANGAN *USER INTERFACE* DAN *USER EXPERIENCE* WEBSITE MANAJEMEN PROYEK MENGGUNAKAN METODE *DOUBLE DIAMOND* (STUDI KASUS MORKHĒ STUDIO)

## PENGEMBANGAN *USER INTERFACE* DAN *USER EXPERIENCE* WEBSITE MANAJEMEN PROYEK MENGGUNAKAN METODE *DOUBLE DIAMOND* (STUDI KASUS MORKHĒ STUDIO)

Repositori ini berisi kode sumber prototipe website manajemen proyek yang dikembangkan untuk penelitian skripsi. Studi kasus penelitian menggunakan Morkhē Studio, sebuah agensi kreatif yang membutuhkan ruang kerja terpusat untuk mengelola proyek dan tugas tim.

Prototipe ini dirancang untuk dua sudut pandang pengguna, yaitu Project Manager (PM) dan Staf. Fokus perancangannya mencakup alur navigasi, penyusunan informasi proyek dan tugas, pemantauan pekerjaan, serta dukungan terhadap aktivitas kerja harian.

## Fitur

- **Dasbor** untuk melihat ringkasan proyek, tugas, dan beban kerja anggota.
- **Direktori Proyek** untuk membuat, mengubah, dan melihat detail proyek.
- **Ruang Kerja** dengan tampilan Kanban, Daftar, Timeline, dan Kalender.
- **Manajemen Tugas** dengan penugasan anggota, status, prioritas, tanggal dan jam tenggat, subtugas, lampiran, serta diskusi.
- **Notifikasi dan pengingat tugas** untuk membantu pengguna memantau pekerjaan.
- **Penyimpanan draf** pada formulir pembuatan dan pengeditan proyek atau tugas.

## Akses prototipe

- [GitHub Pages](https://ardeszubka.github.io/PM-MORKHE-DASHBOARD/)
- [Cloudflare](https://pm-morkhe-dashboard.ardeszubkaputra.workers.dev/)

Data prototipe disimpan di browser melalui localStorage. Data pada kedua alamat tersimpan secara terpisah. Untuk sesi pengujian, gunakan satu alamat yang sama dari awal hingga selesai.

## Menjalankan secara lokal

Siapkan Node.js 22 dan npm, lalu buka terminal pada folder proyek.

```bash
npm install
npm run dev
```

Buka http://localhost:3000 di browser. Pada PowerShell Windows, perintah dapat dijalankan dengan `npm.cmd` jika pemanggilan `npm` melalui skrip PowerShell tidak diizinkan.

Untuk membuat hasil build dan memeriksa TypeScript, gunakan

```bash
npm run build
npm run lint
```

## Teknologi

React, TypeScript, Vite, Tailwind CSS, dan Express.

## Struktur proyek

```text
src/           Kode aplikasi dan halaman
assets/        Aset visual
public/        Aset statis
tests/         Pengujian aplikasi
server.ts      Server lokal
```

## Identitas penelitian

| Keterangan | Isi |
| --- | --- |
| Penyusun | Ardes Zubka Putra |
| NPM | 140810210009 |
| Program studi | Teknik Informatika |
| Perguruan tinggi | Universitas Padjadjaran |
| Dosen pembimbing I | Mira Suryani, S.Pd., M.Kom. |
| Dosen pembimbing II | Dr. Juli Rejito, M.Kom. |
| Dosen penguji I | *TBA* |
| Dosen penguji II | *TBA* |
| Dosen penguji III | *TBA* |

## Catatan penelitian

Repositori ini digunakan sebagai dokumentasi implementasi prototipe untuk kebutuhan penelitian dan pengujian usability. Data bawaan yang tersedia di dalam aplikasi merupakan data simulasi untuk mendukung skenario pengujian.
