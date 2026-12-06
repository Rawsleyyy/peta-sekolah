# 📡 Peta Sinyal Sekolah — SMK Negeri 1 Sawit

Media pembelajaran interaktif berbasis simulasi dan gamifikasi untuk mata pelajaran **Informatika Kelas XI TJKT**. Siswa berperan sebagai **konsultan jaringan** yang menyelidiki kualitas sinyal Wi-Fi di berbagai area sekolah, mengategorikan performa koneksi, dan menentukan kelayakannya untuk skenario bisnis digital.

🌐 **Demo Live:** https://peta-sinyal-sekolah.netlify.app

---

## ✨ Fitur Utama

- **100% Client-Side & Offline-Ready:** Berjalan langsung di browser tanpa backend maupun aset/CDN eksternal, dilengkapi *Service Worker* (`sw.js`) dan penyimpanan progres lokal (`localStorage`).
- **Denah Sekolah Interaktif (SVG):** Menampilkan 5 titik area pengukuran Wi-Fi (**Lab Komputer**, **Ruang Guru**, **Perpustakaan**, **Kantin**, dan **Tempat Ibadah**) dengan perbandingan kondisi pagi hari dan jam istirahat.
- **3 Level Misi Berjenjang:**
  1. **Level 1 — Membaca Data:** Memprediksi kekuatan sinyal, membuka kartu data *speedtest* (Unduh, Unggah, Ping), dan memahami konversi satuan (`1 MB/s = 8 Mbps`).
  2. **Level 2 — Kategorisasi Sinyal:** Mengelompokkan sinyal ke kategori **Kuat**, **Sedang**, atau **Lemah** sesuai tabel kriteria dengan umpan balik bertingkat (*scaffolding*).
  3. **Level 3 — Kelayakan Bisnis Digital:** Menilai apakah kualitas koneksi suatu area memenuhi syarat minimum untuk menjalankan skenario usaha digital tertentu.
- **Evaluasi Akhir & Kartu Ringkasan:**
  - Refleksi pola jaringan pagi vs jam istirahat.
  - Kuis akhir 5 soal pilihan ganda.
  - Sistem poin, lencana (*badges*), gelar konsultan, tombol **Salin Ringkasan**, serta mode **Cetak / Simpan PDF** (`@media print`).
- **Mode Individu & Kelompok + Kontrol Guru:**
  - Mendukung penggunaan individu di ponsel maupun kelompok di PC lab (dengan pembagian peran *Pengamat Data*, *Pencatat*, dan *Penyimpul*).
  - Dilengkapi halaman **Info & Panduan Guru** untuk mengatur tampilan Papan Peringkat Lokal (juga bisa dinonaktifkan via parameter URL `?peringkat=off`) dan efek suara Web Audio.

---

## 📊 Kriteria Kategori Sinyal

| Kategori | Unduh (Download) | Unggah (Upload) | Ping (Latency) |
| :--- | :--- | :--- | :--- |
| ▲ **Kuat** | ≥ 25 Mbps | ≥ 10 Mbps | ≤ 40 ms |
| ● **Sedang** | ≥ 10 Mbps | ≥ 3 Mbps | ≤ 100 ms |
| ▼ **Lemah** | < 10 Mbps | < 3 Mbps | > 100 ms |

---

## 🗂️ Struktur Proyek

```text
media-tekpem/
├── index.html       # Struktur 10 layar SPA & denah SVG interaktif
├── css/
│   └── style.css    # Desain responsif, aksesibel (WCAG AA), & gaya cetak PDF
├── js/
│   ├── app.js       # Controller utama, navigasi layar, DOM & Service Worker
│   ├── data.js      # Data area sekolah, speedtest, skenario bisnis, & soal kuis
│   ├── engine.js    # Logika penilaian, perbandingan syarat bisnis, & Web Audio
│   └── state.js     # Manajemen state & papan peringkat lokal (localStorage)
├── sw.js            # Service Worker untuk dukungan offline
└── netlify.toml     # Konfigurasi publish statis Netlify
```

---

## 🚀 Cara Menjalankan Secara Lokal

> **Catatan:** Jangan membuka `index.html` langsung dengan protokol `file://` karena aplikasi ini menggunakan **ES Module** (`<script type="module">`) dan **Service Worker**. Jalankan melalui server HTTP lokal.

1. Buka terminal di folder proyek, lalu jalankan:
   ```powershell
   npx serve .
   ```
   *(Atau gunakan ekstensi **Live Server** di VS Code dengan klik kanan `index.html` → **Open with Live Server**.)*
2. Buka alamat `http://localhost:3000` (atau port yang tampil di terminal) melalui browser.

---

## 🛠️ Kustomisasi Data oleh Guru

Guru dapat memperbarui angka hasil *speedtest* riil di sekolah, skenario bisnis, maupun butir soal kuis langsung melalui file `js/data.js` tanpa perlu mengubah logika aplikasi.
