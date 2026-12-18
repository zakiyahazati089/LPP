# Algoritma

## 1. Durasi kegiatan
| Mode | Durasi harapan $t_e$ | Varians |
|---|---|---|
| CPM | $m$ | 0 |
| PERT | $(a + 4m + b)/6$ | $((b-a)/6)^2$ |

Setelah dipercepat $c$ hari: durasi $= \max(1, t_e - c)$. Biaya percepatan $= c \times$ biaya per hari.

## 2. Jadwal jaringan kerja
- **Forward pass:** $ES_i = \max(EF_{pred})$, $EF_i = ES_i + d_i$. Durasi proyek $T = \max EF$.
- **Backward pass:** $LF_i = \min(LS_{suksesor})$ (atau $T$ bila tidak punya suksesor), $LS_i = LF_i - d_i$.
- **Slack:** $LS_i - ES_i$. Kegiatan dengan slack 0 adalah **kritis**.
- Prasyarat data: kegiatan di `skenario.json` harus ditulis dalam urutan topologis (predecessor lebih dulu). Aturan ini divalidasi oleh `Proyek`.

## 3. Jalur kritis & peluang tepat waktu (PERT)
Bila ada beberapa jalur kritis, dipilih yang jumlah variansnya terbesar. Dengan $\sigma = \sqrt{\sum \sigma_i^2}$ sepanjang jalur itu:

$$P(\text{tepat waktu}) = \Phi\left(\frac{D - T}{\sigma}\right)$$

$\Phi$ dihitung dengan aproksimasi fungsi error (`statistikService.erf`). Jika $\sigma = 0$ (mode CPM), peluang bernilai 0 atau 1.

## 4. Simulasi Monte Carlo
Untuk menampilkan "Peluang tepat waktu", server mengambil 800 sampel durasi per kegiatan dari distribusi **Beta-PERT**, dengan $\alpha = 1 + 4\frac{m-a}{b-a}$ dan $\beta = 1 + 4\frac{b-m}{b-a}$, durasi $= a + (b-a)\cdot\text{Beta}(\alpha,\beta)$. Peluang = proporsi sampel yang selesai ≤ deadline. Sampel Beta dibuat dari dua sampel Gamma (Marsaglia-Tsang).

## 5. Konsultan (greedy)
Selama peluang < 85% dan dana cukup:
1. Kandidat = kegiatan kritis yang masih bisa dipercepat (dan pasangan dua kegiatan, untuk jalur kritis paralel).
2. Hitung penghematan durasi proyek untuk tiap kandidat.
3. Pilih kandidat dengan **biaya per hari terhemat** terendah.

## 6. Kejadian acak (mode PERT)
Maksimal dua kali pengundian per proyek. Tiap undian terjadi dengan peluang tertentu per level; 70% kejadian buruk (menambah hari), 30% kejadian baik (menghemat hari), pada satu kegiatan acak.

## 7. Skor & bintang
$$\text{skor} = \text{hadiah} - \text{biaya crashing} - \text{biaya konsultan} - \text{hari terlambat} \times \text{penalti}$$

| Bintang | Syarat |
|---|---|
| 0 | Terlambat |
| 1 | Tepat waktu |
| 2 | Tepat waktu dan dana terpakai ≤ 75% |
| 3 | Tepat waktu dan dana terpakai ≤ 40% |
