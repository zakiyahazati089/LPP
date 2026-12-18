
# 🏗️ Proyek Rush: Simulasi Percepatan Proyek Berbasis CPM / PERT

Aplikasi web berbasis Node.js untuk mensimulasikan **manajemen proyek**. Pemain berperan sebagai manajer proyek yang harus memilih kegiatan mana yang dipercepat (*crashing*) dengan dana terbatas agar proyek selesai sebelum tenggat. Perhitungan jaringan kerja memakai **CPM (Critical Path Method)** dan **PERT (Program Evaluation and Review Technique)**. Dibuat sebagai Proyek Besar Mata Kuliah Logika Pemrograman.

---

## 👥 Anggota Kelompok
1. **[Nama Anggota 1]** ([NIM]) – *[Tugas, mis. Database Sequelize & Backend CRUD]*
2. **[Nama Anggota 2]** ([NIM]) – *[Tugas, mis. OOP Engine & Algoritma CPM/PERT]*
3. **[Nama Anggota 3]** ([NIM]) – *[Tugas, mis. Frontend EJS & Dokumentasi]*

---

## ✨ Fitur Utama & Pemenuhan Kriteria
- **Arsitektur OOP & Inheritance:** kelas abstrak `EntitasProyek` diturunkan menjadi `Kegiatan` dan `KejadianAcak`; kelas `Proyek` menggabungkan semuanya.
- **Algoritma Matematis:** *forward pass*, *backward pass*, slack, jalur kritis, durasi harapan PERT $t_e = \frac{a + 4m + b}{6}$, varians $\sigma^2 = \left(\frac{b-a}{6}\right)^2$, peluang tepat waktu $P(T \le D) = \Phi\!\left(\frac{D - T}{\sigma}\right)$, simulasi Monte Carlo dengan distribusi Beta-PERT, dan algoritma *greedy* "konsultan" untuk menyarankan percepatan.
- **Database Relasional (Sequelize):** relasi *One-to-Many* antara tabel `Players` (CRUD lengkap) dan `SimulationLogs` (riwayat permainan).
- **Asynchronous Workflow:** `async/await` pada query Sequelize dan pembacaan skenario level (`fs.promises`) dari `data/skenario.json`.
- **Frontend EJS:** `layout.ejs` (*template inheritance*) dengan halaman Beranda, Pilih Level, Simulasi, dan Hasil.
- **Game interaktif:** animasi kanvas (derek, pekerja, hujan, material telat, dll.), tiga level, mode CPM (santai) dan PERT (dengan kejutan), sistem bintang dan skor.
- **Pengujian otomatis:** unit test dan uji integrasi dengan `node:test` bawaan Node.js.

---

## 🛠️ Teknologi yang Digunakan
- **Runtime:** Node.js
- **Framework:** Express.js
- **Template Engine:** EJS (`express-ejs-layouts`)
- **ORM & Database:** Sequelize & SQLite3
- **Styling:** Bootstrap 5 (CDN) + CSS kustom

---

## 🚀 Cara Instalasi dan Menjalankan Aplikasi

### 1. Prasyarat
Pastikan sudah menginstal [Node.js](https://nodejs.org/) (versi 18 atau lebih baru) dan Git.

### 2. Clone Repositori
```bash
git clone https://github.com/username-anda/TugasBesarLPP.git
cd TugasBesarLPP
```

### 3. Instal Dependensi
```bash
npm install
```

### 4. Jalankan Server
```bash
npm start
```
Buka **http://localhost:3000** di browser. File database `database.sqlite` dibuat otomatis saat pertama kali dijalankan.

### 5. Jalankan Pengujian
```bash
npm test
```

---

## 🎮 Cara Bermain
1. Di **Beranda**, tambahkan pemain lalu tekan **▶ Main**.
2. Pilih **level** dan **mode** (PERT = ada kejutan acak, CPM = tanpa kejutan).
3. Atur hari percepatan tiap kegiatan dengan tombol **+ / −**. Dana terbatas, jadi percepat kegiatan **merah** (jalur kritis), bukan yang biru.
4. Pantau **peluang tepat waktu**, lalu tekan **▶ JALANKAN PROYEK!**.
5. Lihat skor dan bintang di halaman hasil. Raih ≥ 1 bintang untuk membuka level berikutnya.

Skor = hadiah − biaya crashing − biaya konsultan − (hari terlambat × penalti).
Bintang: terlambat = 0, tepat waktu = 1, dana terpakai ≤ 75% = 2, dana terpakai ≤ 40% = 3.

---

## 📁 Struktur Folder
```
├── app.js                  # titik masuk: Express, middleware, routes, sinkronisasi DB
├── classes/                # OOP: EntitasProyek, Kegiatan, KejadianAcak, Proyek
├── config/                 # database.js (Sequelize) & game.js (konstanta)
├── controllers/            # playerController (CRUD), simController (simulasi)
├── data/                   # skenario.json (level, kegiatan, kejadian acak)
├── docs/                   # dokumentasi arsitektur, algoritma, dan API
├── models/                 # Player, SimulationLog + relasi
├── public/                 # css/style.css, js/simulation.js (UI & animasi)
├── routes/                 # playerRoutes, simRoutes
├── services/               # statistik, CPM/PERT, simulasi, skor, skenario, progres
├── tests/                  # unit test & uji integrasi
└── views/                  # layout.ejs, home, levels, simulation, results, dll.
```

Dokumentasi lanjutan ada di folder [`docs/`](docs).
