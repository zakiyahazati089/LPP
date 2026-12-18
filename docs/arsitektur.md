# Arsitektur Aplikasi

Pola yang dipakai: **MVC + Service Layer**.

| Lapisan | Folder | Tanggung jawab |
|---|---|---|
| Model | `models/` | Skema tabel & relasi (Sequelize) |
| View | `views/` | Tampilan EJS dengan `layout.ejs` sebagai induk |
| Controller | `controllers/` | Menerima request, memanggil service, memilih respons |
| Service | `services/` | Logika bisnis: CPM/PERT, simulasi, skor, pembacaan skenario |
| Domain (OOP) | `classes/` | Objek proyek: `Proyek`, `Kegiatan`, `KejadianAcak` |
| Data | `data/skenario.json` | Definisi level, kegiatan, dan kejadian acak |

## Hierarki Kelas
```mermaid
classDiagram
  class EntitasProyek {
    <<abstract>>
    +kode
    +nama
    +deskripsi()
  }
  class Kegiatan {
    +pred[]
    +a, m, b
    +biayaCrash
    +maksCrash
    +te(mode)
    +varians(mode)
    +sampel(mode)
  }
  class KejadianAcak {
    +delta
    +buruk
  }
  class Proyek {
    +kegiatan[]
    +kejadian[]
    +analisis(d)
    +jalurKritis(an, mode)
    +peluangTepatWaktu(T, sigma)
    +normalisasiCrash(input)
  }
  EntitasProyek <|-- Kegiatan
  EntitasProyek <|-- KejadianAcak
  Proyek o-- Kegiatan
  Proyek o-- KejadianAcak
```

## Diagram Relasi Database (ERD)
```mermaid
erDiagram
  PLAYERS ||--o{ SIMULATION_LOGS : "memiliki"
  PLAYERS {
    int id PK
    string nama UK
    datetime createdAt
    datetime updatedAt
  }
  SIMULATION_LOGS {
    int id PK
    int PlayerId FK
    int level
    string namaLevel
    string mode
    float deadline
    float durasiSelesai
    float keterlambatan
    float biayaCrashing
    int pakaiKonsultan
    float skor
    int bintang
    text pelajaran
    json kejadian
    json rencanaCrash
  }
```
Menghapus `Player` ikut menghapus seluruh `SimulationLog` miliknya (`ON DELETE CASCADE`).

## Alur Satu Permainan
1. Klien membuka `GET /simulation/level/:level`; server memeriksa pemain dan status kunci level.
2. Setiap kali pemain mengubah percepatan, klien memanggil `POST /simulation/analyze`; server menghitung jadwal CPM, jalur kritis, dan peluang tepat waktu.
3. Tombol **Konsultan** memanggil `POST /simulation/suggest` (algoritma greedy).
4. Tombol **Jalankan** memanggil `POST /simulation/run`: server mengacak durasi (Beta-PERT), menerapkan kejadian acak, menghitung skor, menyimpan `SimulationLog`, lalu mengirim jadwal realisasi untuk dianimasikan.
5. Klien membuka `GET /simulation/results/:id`.

Server selalu memvalidasi ulang rencana percepatan (`Proyek.normalisasiCrash`), sehingga klien tidak bisa melebihi dana atau batas hari percepatan.
