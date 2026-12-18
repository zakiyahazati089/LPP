# Dokumentasi Rute

## Halaman (HTML)
| Metode | Rute | Keterangan |
|---|---|---|
| GET | `/` | Beranda: daftar pemain & papan skor |
| POST | `/players` | Tambah pemain (CREATE) |
| GET | `/players/:id/edit` | Form ubah nama pemain |
| POST | `/players/:id/update` | Simpan perubahan (UPDATE) |
| POST | `/players/:id/delete` | Hapus pemain beserta riwayat (DELETE) |
| GET | `/players/:id/levels` | Pilih level & mode, lihat bintang |
| GET | `/simulation/level/:level?player=ID&mode=PERT\|CPM` | Halaman permainan |
| GET | `/simulation/results/:id` | Halaman hasil satu simulasi |
| POST | `/simulation/logs/:id/delete` | Hapus satu riwayat |

## Endpoint JSON (dipanggil `fetch()` dari `public/js/simulation.js`)

### `POST /simulation/analyze`
Body: `{ "level": 1, "mode": "PERT", "crash": { "B": 2, "C": 1 } }`
Respons: `durasi`, `ES`, `EF`, `LS`, `LF`, `slack`, `T`, `kritis[]`, `jalurKritis[]`, `sigma`, `peluangRumus`, `peluangMC`, `biaya`, `danaSisa`, `tip`.
Galat: `400` bila biaya melebihi dana, `404` bila level tidak ada.

### `POST /simulation/suggest`
Body: `{ "level": 1, "mode": "PERT" }` → `{ "crash": { "A": 0, "B": 2, ... } }`

### `POST /simulation/run`
Body: `{ "playerId": 1, "level": 1, "mode": "PERT", "crash": { ... }, "hint": 0 }`
Respons: `logId`, `durasi`, `ES`, `EF`, `T`, `kritis[]`, `kejadian[]`, `telat`, `skor`, `bintang`.
Galat: `403` bila level masih terkunci, `404` bila pemain/level tidak ada.
