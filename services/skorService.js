const cfg = require('../config/game');

/**
 * Menghitung skor akhir, bintang, dan pelajaran.
 * skor = hadiah - biaya crashing - biaya konsultan - (hari telat x penalti)
 */
function hitungSkor(proyek, { T, crash, hint, kritisRencana }) {
  const biaya = proyek.biaya(crash);
  const biayaKonsultan = hint * cfg.BIAYA_KONSULTAN;
  const telat = Math.max(0, T - proyek.deadline);
  const skor = proyek.hadiah - biaya - biayaKonsultan - telat * proyek.penalti;
  const danaTerpakai = (biaya + biayaKonsultan) / proyek.dana;

  let bintang = 0;
  if (telat <= 1e-9) {
    if (danaTerpakai <= cfg.BATAS_BINTANG_3) bintang = 3;
    else if (danaTerpakai <= cfg.BATAS_BINTANG_2) bintang = 2;
    else bintang = 1;
  }

  // Dana yang dipakai mempercepat kegiatan yang TIDAK kritis (rencana awal) dianggap pemborosan
  const kritis = new Set(kritisRencana);
  const boros = proyek.kegiatan
    .filter((k) => !kritis.has(k.kode))
    .reduce((s, k) => s + (crash[k.kode] || 0) * k.biayaCrash, 0);

  let pelajaran;
  if (boros > 0) pelajaran = `💸 ${boros} jt terbuang untuk mempercepat kegiatan yang tidak kritis. Itu tidak memperpendek proyek!`;
  else if (biaya > 0) pelajaran = '🧠 Semua crashing tepat sasaran di jalur kritis.';
  else pelajaran = '🧠 Tanpa crashing: hemat, tetapi berisiko terlambat.';

  return { biaya, biayaKonsultan, telat, skor, danaTerpakai, bintang, boros, pelajaran };
}

module.exports = { hitungSkor };
