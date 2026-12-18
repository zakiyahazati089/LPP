const cfg = require('../config/game');

/**
 * Menjalankan proyek: durasi tiap kegiatan diacak (Beta-PERT), dikurangi hari percepatan,
 * lalu (mode PERT) dapat ditimpa kejadian tak terduga. Mengembalikan jadwal realisasi.
 */
function jalankanProyek(proyek, mode, crash, rng = Math.random) {
  const durasi = {};
  for (const k of proyek.kegiatan) {
    durasi[k.kode] = Math.max(1, k.sampel(mode, rng) - (crash[k.kode] || 0));
  }

  const kejadian = [];
  if (mode === cfg.MODE.PERT) {
    const buruk = proyek.kejadian.filter((e) => e.buruk);
    const baik = proyek.kejadian.filter((e) => !e.buruk);
    for (let i = 0; i < cfg.JUMLAH_KEJADIAN_MAKS; i++) {
      if (rng() >= proyek.peluangKejadian) continue;
      const daftar = rng() < cfg.PELUANG_KEJADIAN_BURUK ? buruk : baik;
      const e = daftar[Math.floor(rng() * daftar.length)];
      const k = proyek.kegiatan[Math.floor(rng() * proyek.kegiatan.length)];
      durasi[k.kode] = Math.max(1, durasi[k.kode] + e.delta);
      kejadian.push({
        kejadian: e.kode,
        kode: k.kode,
        delta: e.delta,
        teks: `${e.nama} (${k.nama}: ${e.delta > 0 ? '+' : ''}${e.delta} hari)`
      });
    }
  }

  const an = proyek.analisis(durasi);
  return { durasi, kejadian, ES: an.ES, EF: an.EF, T: an.T, kritis: an.kritis };
}

module.exports = { jalankanProyek };
