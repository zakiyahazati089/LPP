// Konstanta permainan & simulasi (satu tempat agar mudah diubah)
module.exports = {
  PORT: process.env.PORT || 3000,
  BIAYA_KONSULTAN: 5,        // pengurang skor tiap memakai saran konsultan (juta)
  TARGET_PELUANG_SARAN: 0.85, // target peluang tepat waktu untuk algoritma saran
  SAMPEL_MONTE_CARLO: 800,    // jumlah percobaan Monte Carlo untuk estimasi peluang
  JUMLAH_KEJADIAN_MAKS: 2,    // maksimum kejadian acak per proyek (mode PERT)
  PELUANG_KEJADIAN_BURUK: 0.7,
  BATAS_BINTANG_3: 0.4,       // dana terpakai <= 40%  => 3 bintang
  BATAS_BINTANG_2: 0.75,      // dana terpakai <= 75%  => 2 bintang
  MODE: { CPM: 'CPM', PERT: 'PERT' }
};
