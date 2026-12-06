/**
 * Data statis "Peta Sinyal Sekolah" (SMK Negeri 1 Sawit).
 * Seluruh data pengukuran dan soal disusun modular di satu file agar mudah
 * diperbarui dengan hasil pengukuran riil di sekolah.
 */

export const CATEGORY_RULES = {
  kuat: { label: "Kuat", minDownload: 25, minUpload: 10, maxPing: 40, color: "#2E7D32", icon: "▲" },
  sedang: { label: "Sedang", minDownload: 10, minUpload: 3, maxPing: 100, color: "#F9A825", icon: "●" },
  lemah: { label: "Lemah", minDownload: 0, minUpload: 0, maxPing: 999, color: "#C62828", icon: "▼" }
};

export const AREAS_DATA = [
  {
    id: "lab-komputer",
    name: "Lab Komputer",
    measuredAt: "Pagi (07.30 WIB) — Pengguna sedikit",
    shortTime: "Pagi 07.30",
    period: "pagi",
    locationNote: "Dekat access point utama lab dengan jalur kabel LAN ke router pusat.",
    speedtest: { download: 48.5, upload: 24.2, ping: 18 },
    correctCategory: "kuat",
    categoryExplanation:
      "Unduh 48,5 Mbps (≥ 25 Mbps), Unggah 24,2 Mbps (≥ 10 Mbps), dan Ping 18 ms (≤ 40 ms), sehingga seluruh indikator memenuhi batas kategori Kuat.",
    level1Question: {
      prompt: "Kecepatan unduh Lab Komputer adalah 48 Mbps. Jika dikonversi ke satuan MB/s (dibagi 8), nilainya sekitar...",
      options: ["6 MB/s", "48 MB/s", "384 MB/s"],
      answerIndex: 0,
      explanation: "1 Byte = 8 bit, sehingga 48 Mbps ÷ 8 = 6 MB/s."
    },
    businessScenario: {
      title: "Video Konferensi & Presentasi Klien",
      requirement: "Minimal Unduh 15 Mbps, Unggah 10 Mbps, Ping < 50 ms",
      minDownload: 15,
      minUpload: 10,
      maxPing: 50,
      isFeasible: true,
      reasons: [
        {
          id: "r1",
          text: "Layak karena Unduh (48,5 Mbps), Unggah (24,2 Mbps), dan Ping (18 ms) melampaui standar.",
          isCorrect: true
        },
        {
          id: "r2",
          text: "Layak karena ruang lab memiliki banyak komputer.",
          isCorrect: false
        },
        {
          id: "r3",
          text: "Tidak layak karena ping 18 ms terlalu tinggi untuk video.",
          isCorrect: false
        }
      ]
    }
  },
  {
    id: "perpustakaan",
    name: "Perpustakaan",
    measuredAt: "Pagi (08.15 WIB) — Pengguna sedang",
    shortTime: "Pagi 08.15",
    period: "pagi",
    locationNote: "Sinyal melewati sekat rak buku dan dinding ruang baca.",
    speedtest: { download: 18.4, upload: 6.5, ping: 45 },
    correctCategory: "sedang",
    categoryExplanation:
      "Unduh 18,4 Mbps (10–24,9 Mbps), Unggah 6,5 Mbps (3–9,9 Mbps), dan Ping 45 ms (41–100 ms), sehingga masuk kategori Sedang.",
    level1Question: {
      prompt: "Untuk mengunggah foto katalog produk ke toko online, indikator utama yang menentukan kecepatan kirim file adalah...",
      options: ["Unduh (18,4 Mbps)", "Unggah (6,5 Mbps)", "Ping (45 ms)"],
      answerIndex: 1,
      explanation: "Unggah (Upload) mengukur kecepatan mengirim data dari perangkat ke server/internet, seperti upload foto katalog."
    },
    businessScenario: {
      title: "Admin Toko Online & Upload Katalog",
      requirement: "Minimal Unduh 10 Mbps, Unggah 5 Mbps, Ping < 80 ms",
      minDownload: 10,
      minUpload: 5,
      maxPing: 80,
      isFeasible: true,
      reasons: [
        {
          id: "r1",
          text: "Layak karena suasana perpustakaan tenang untuk bekerja.",
          isCorrect: false
        },
        {
          id: "r2",
          text: "Layak karena Unduh (18,4 Mbps ≥ 10), Unggah (6,5 Mbps ≥ 5), dan Ping (45 ms < 80) memenuhi syarat.",
          isCorrect: true
        },
        {
          id: "r3",
          text: "Tidak layak karena kecepatan unduhnya di bawah 25 Mbps.",
          isCorrect: false
        }
      ]
    }
  },
  {
    id: "ruang-guru",
    name: "Ruang Guru",
    measuredAt: "Pagi (08.30 WIB) — Pengguna sedikit",
    shortTime: "Pagi 08.30",
    period: "pagi",
    locationNote: "Memiliki access point khusus area administrasi dan pengajaran.",
    speedtest: { download: 32.0, upload: 15.0, ping: 22 },
    correctCategory: "kuat",
    categoryExplanation:
      "Unduh 32,0 Mbps (≥ 25 Mbps), Unggah 15,0 Mbps (≥ 10 Mbps), dan Ping 22 ms (≤ 40 ms), sehingga termasuk kategori Kuat.",
    level1Question: {
      prompt: "Jika kecepatan unduh di Ruang Guru 32 Mbps, berapa kecepatan setaranya dalam satuan MB/s (MegaByte per detik)?",
      options: ["4 MB/s", "16 MB/s", "256 MB/s"],
      answerIndex: 0,
      explanation: "Rumus konversi Mbps ke MB/s adalah dibagi 8: 32 Mbps ÷ 8 = 4 MB/s."
    },
    businessScenario: {
      title: "Live Streaming Jualan Daring",
      requirement: "Minimal Unduh 15 Mbps, Unggah 10 Mbps, Ping < 50 ms",
      minDownload: 15,
      minUpload: 10,
      maxPing: 50,
      isFeasible: true,
      reasons: [
        {
          id: "r1",
          text: "Tidak layak karena kecepatan unggah masih di bawah 20 Mbps.",
          isCorrect: false
        },
        {
          id: "r2",
          text: "Layak karena diukur pada pukul 08.30 WIB di dalam ruangan.",
          isCorrect: false
        },
        {
          id: "r3",
          text: "Layak karena Unduh (32,0 Mbps), Unggah (15,0 Mbps), dan Ping (22 ms) memenuhi syarat minimal live streaming.",
          isCorrect: true
        }
      ]
    }
  },
  {
    id: "kantin",
    name: "Kantin",
    measuredAt: "Istirahat (10.15 WIB) — Pengguna padat",
    shortTime: "Istirahat 10.15",
    period: "istirahat",
    locationNote: "Area terbuka jauh dari access point utama dan dipadati puluhan ponsel siswa saat istirahat.",
    speedtest: { download: 4.2, upload: 1.1, ping: 145 },
    correctCategory: "lemah",
    categoryExplanation:
      "Unduh hanya 4,2 Mbps (< 10 Mbps), Unggah 1,1 Mbps (< 3 Mbps), dan Ping tinggi 145 ms (> 100 ms), sehingga masuk kategori Lemah.",
    level1Question: {
      prompt: "Ping di Kantin terukur 145 ms pada jam istirahat. Apa arti nilai Ping yang tinggi tersebut?",
      options: [
        "Kecepatan unduh otomatis naik menjadi 145 Mbps",
        "Jumlah perangkat yang terhubung sangat sedikit",
        "Koneksi lambat merespons (waktu tunda/delay tinggi)"
      ],
      answerIndex: 2,
      explanation: "Ping mengukur waktu tunda (latency) dalam milidetik (ms). Makin besar angka Ping, makin lama jeda respons koneksi."
    },
    businessScenario: {
      title: "Live Streaming Jualan Daring",
      requirement: "Minimal Unduh 15 Mbps, Unggah 10 Mbps, Ping < 50 ms",
      minDownload: 15,
      minUpload: 10,
      maxPing: 50,
      isFeasible: false,
      reasons: [
        {
          id: "r1",
          text: "Layak karena kantin selalu ramai pembeli saat jam istirahat.",
          isCorrect: false
        },
        {
          id: "r2",
          text: "Tidak layak karena Unduh (4,2 Mbps), Unggah (1,1 Mbps), dan Ping (145 ms) jauh di bawah standar live streaming.",
          isCorrect: true
        },
        {
          id: "r3",
          text: "Tidak layak karena angka ping 145 ms lebih kecil dari 200 ms.",
          isCorrect: false
        }
      ]
    }
  },
  {
    id: "tempat-ibadah",
    name: "Tempat Ibadah",
    measuredAt: "Istirahat (10.25 WIB) — Pengguna sedang",
    shortTime: "Istirahat 10.25",
    period: "istirahat",
    locationNote: "Bangunan terpisah di sisi selatan dengan cakupan sinyal Wi-Fi menengah.",
    speedtest: { download: 11.5, upload: 4.0, ping: 68 },
    correctCategory: "sedang",
    categoryExplanation:
      "Unduh 11,5 Mbps (≥ 10 Mbps), Unggah 4,0 Mbps (≥ 3 Mbps), dan Ping 68 ms (≤ 100 ms), sehingga memenuhi kategori Sedang (belum cukup untuk Kuat).",
    level1Question: {
      prompt: "Pada hasil Ping 68 ms di Tempat Ibadah, singkatan satuan 'ms' berarti...",
      options: [
        "Megabit per second",
        "Milidetik (millisecond)",
        "Megabyte per second"
      ],
      answerIndex: 1,
      explanation: "ms adalah singkatan dari milidetik (millisecond), yaitu satuan waktu tunda pengiriman paket data bolak-balik."
    },
    businessScenario: {
      title: "Kasir Digital / Pembayaran QRIS",
      requirement: "Minimal Unduh 5 Mbps, Unggah 2 Mbps, Ping < 100 ms",
      minDownload: 5,
      minUpload: 2,
      maxPing: 100,
      isFeasible: true,
      reasons: [
        {
          id: "r1",
          text: "Layak karena Unduh (11,5 Mbps ≥ 5), Unggah (4,0 Mbps ≥ 2), dan Ping (68 ms < 100) sudah cukup untuk transaksi kasir digital.",
          isCorrect: true
        },
        {
          id: "r2",
          text: "Tidak layak karena semua transaksi QRIS wajib kecepatan minimal 25 Mbps.",
          isCorrect: false
        },
        {
          id: "r3",
          text: "Layak karena tidak membutuhkan koneksi internet sama sekali.",
          isCorrect: false
        }
      ]
    }
  }
];

export const LEVELS_META = [
  {
    level: 1,
    title: "Level 1: Membaca Data",
    tp: "TP1",
    subtitle: "Pahami indikator Unduh, Unggah, Ping, satuan, dan konversi Mbps ke MB/s.",
    badgeId: "pengamat-teliti"
  },
  {
    level: 2,
    title: "Level 2: Kategorisasi Sinyal",
    tp: "TP2",
    subtitle: "Kelompokkan sinyal 5 area sekolah ke kategori Kuat, Sedang, atau Lemah.",
    badgeId: "penakluk-sinyal"
  },
  {
    level: 3,
    title: "Level 3: Kelayakan Bisnis",
    tp: "TP3 + Refleksi & Kuis",
    subtitle: "Nilai kelayakan usaha digital di tiap area, lalu tuntaskan refleksi dan kuis akhir.",
    badgeId: "konsultan-bisnis"
  }
];

export const REFLECTION_CONCLUSIONS = [
  {
    id: "c1",
    text: "Kualitas sinyal turun saat jam istirahat karena banyak pengguna berbagi bandwidth (kepadatan tinggi) dan lokasi jauh dari access point meningkatkan ping.",
    isRecommended: true
  },
  {
    id: "c2",
    text: "Kecepatan internet sekolah hanya dipengaruhi oleh warna bangunan dan tidak berhubungan dengan jumlah pengguna aktif.",
    isRecommended: false
  },
  {
    id: "c3",
    text: "Semakin banyak siswa yang mengakses Wi-Fi secara bersamaan, kecepatan unduh pasti meningkat dan ping semakin kecil.",
    isRecommended: false
  }
];

export const PATTERN_SUMMARY =
  "Pada pagi hari (07.30–08.30 WIB) saat pengguna masih sedikit, area dekat access point seperti Lab Komputer (48,5 Mbps) dan Ruang Guru (32,0 Mbps) memiliki sinyal Kuat dengan ping rendah (18–22 ms). Sebaliknya, pada jam istirahat (10.15–10.25 WIB) ketika siswa ramai mengakses Wi-Fi di Kantin, bandwidth terbagi sehingga Unduh turun drastis ke 4,2 Mbps dan Ping melonjak ke 145 ms (Lemah).";

export const QUIZ_DATA = [
  {
    id: "q1",
    tp: "TP1",
    prompt: "Hasil speedtest menunjukkan kecepatan Unduh 40 Mbps. Jika ingin mengetahui kecepatan unduh dalam satuan MB/s (MegaByte per detik), nilainya adalah...",
    options: ["5 MB/s", "32 MB/s", "40 MB/s", "320 MB/s"],
    answerIndex: 0,
    explanation: "1 Byte = 8 bit. Maka 40 Mbps ÷ 8 = 5 MB/s."
  },
  {
    id: "q2",
    tp: "TP1",
    prompt: "Seorang siswa ingin melakukan live streaming video kelas tanpa patah-patah. Dua indikator paling krusial yang harus diperhatikan adalah...",
    options: [
      "Ukuran layar ponsel dan kapasitas baterai",
      "Kecepatan Unggah (Upload) tinggi dan Ping rendah",
      "Kecepatan Unduh saja tanpa peduli nilai Ping",
      "Nama SSID Wi-Fi dan jam pemasangan router"
    ],
    answerIndex: 1,
    explanation: "Live streaming terus mengirim aliran video ke server sehingga butuh Unggah (Upload) memadai serta Ping rendah agar respons real-time."
  },
  {
    id: "q3",
    tp: "TP2",
    prompt: "Suatu area memiliki Unduh 18,4 Mbps, Unggah 6,5 Mbps, dan Ping 45 ms. Berdasarkan tabel kriteria aplikasi, sinyal tersebut termasuk kategori...",
    options: ["Kuat", "Sedang", "Lemah", "Terputus Total"],
    answerIndex: 1,
    explanation: "Untuk Kuat diperlukan minimal Unduh 25 Mbps, Unggah 10 Mbps, dan Ping ≤ 40 ms. Data ini memenuhi batas Sedang (Unduh ≥ 10, Unggah ≥ 3, Ping ≤ 100)."
  },
  {
    id: "q4",
    tp: "TP3",
    prompt: "Skenario Video Konferensi mensyaratkan minimal Unduh 15 Mbps, Unggah 10 Mbps, dan Ping < 50 ms. Mengapa area Kantin (Unduh 4,2 Mbps, Unggah 1,1 Mbps, Ping 145 ms) dinyatakan Tidak Layak?",
    options: [
      "Karena area kantin tidak memiliki colokan listrik di setiap meja",
      "Karena seluruh indikator (Unduh, Unggah, dan Ping) tidak memenuhi ambang batas syarat",
      "Karena aplikasi video konferensi hanya berjalan di pagi hari",
      "Karena kecepatan unggahnya melebihi batas 10 Mbps"
    ],
    answerIndex: 1,
    explanation: "Keputusan kelayakan berbasis data: Unduh 4,2 < 15 Mbps, Unggah 1,1 < 10 Mbps, dan Ping 145 ≥ 50 ms."
  },
  {
    id: "q5",
    tp: "Refleksi",
    prompt: "Mengapa hasil speedtest di area ramai pada jam istirahat cenderung lebih lambat dan memiliki Ping lebih tinggi dibanding pagi hari?",
    options: [
      "Karena router sekolah otomatis mati saat bel istirahat berbunyi",
      "Karena kapasitas bandwidth terbagi ke banyak perangkat bersamaan dan antrean paket data meningkat",
      "Karena satuan Mbps berubah menjadi KB/s setiap pukul 10.00 WIB",
      "Karena suhu udara siang hari mengubah frekuensi kabel UTP menjadi lambat"
    ],
    answerIndex: 1,
    explanation: "Kepadatan pengguna membuat bandwidth access point terbagi rata (kongesti), sehingga throughput per pengguna turun dan latency (Ping) naik."
  }
];

export const BADGES_DATA = [
  {
    id: "pengamat-teliti",
    name: "Pengamat Teliti",
    icon: "🔍",
    criteria: "Menyelesaikan Level 1 (seluruh 5 area)."
  },
  {
    id: "penakluk-sinyal",
    name: "Penakluk Sinyal",
    icon: "📡",
    criteria: "Menyelesaikan Level 2 (kategorisasi seluruh 5 area)."
  },
  {
    id: "konsultan-bisnis",
    name: "Konsultan Bisnis",
    icon: "💼",
    criteria: "Menyelesaikan Level 3 (kelayakan bisnis seluruh 5 area)."
  },
  {
    id: "akurasi-tinggi",
    name: "Akurasi Tinggi",
    icon: "🎯",
    criteria: "Menjawab benar pada percobaan pertama di minimal 4 area."
  },
  {
    id: "tuntas-evaluasi",
    name: "Tuntas Evaluasi",
    icon: "🏆",
    criteria: "Menyelesaikan refleksi dan memperoleh skor kuis akhir ≥ 80%."
  }
];

export const CONSULTANT_TITLES = [
  { min: 0, max: 150, title: "Magang Jaringan" },
  { min: 151, max: 300, title: "Analis Sinyal" },
  { min: 301, max: 450, title: "Konsultan Jaringan Andal" },
  { min: 451, max: Infinity, title: "Konsultan Utama Bisnis Digital" }
];

export const ROLES_META = {
  semua: { label: "Semua Peran", desc: "Mengamati data, mencatat, sekaligus menyimpulkan secara mandiri." },
  pengamat: { label: "Pengamat Data", desc: "Fokus membaca angka Unduh, Unggah, Ping, dan posisi area pada denah." },
  pencatat: { label: "Pencatat", desc: "Mencatat hasil perbandingan angka pada jobsheet dan memilih kategori." },
  penyimpul: { label: "Penyimpul", desc: "Merumuskan alasan berbasis data, refleksi pola, dan keputusan bisnis." }
};
