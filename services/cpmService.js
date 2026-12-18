const cfg = require('../config/game');

/** Analisis lengkap sebuah rencana percepatan: jadwal CPM, jalur kritis, peluang (rumus & Monte Carlo) */
function analisisRencana(proyek, mode, crashInput) {
  const crash = proyek.normalisasiCrash(crashInput);
  const durasi = proyek.durasiRencana(mode, crash);
  const an = proyek.analisis(durasi);
  const { jalur, sigma } = proyek.jalurKritis(an, mode);
  const peluangRumus = proyek.peluangTepatWaktu(an.T, sigma);
  const peluangMC = monteCarlo(proyek, mode, crash);
  const biaya = proyek.biaya(crash);

  let tip;
  if (peluangMC >= 0.75) tip = '✅ Rencana aman. Hati-hati jangan boros dana.';
  else if (an.T > proyek.deadline) tip = '⚠️ Durasi harapan melewati deadline. Percepat kegiatan MERAH.';
  else tip = '⚠️ Tipis! Kejutan bisa bikin terlambat.';

  return {
    crash,
    durasi,
    ES: an.ES, EF: an.EF, LS: an.LS, LF: an.LF, slack: an.slack,
    T: an.T,
    kritis: an.kritis,
    jalurKritis: jalur,
    sigma,
    peluangRumus,
    peluangMC,
    biaya,
    danaSisa: proyek.dana - biaya,
    tip
  };
}

/** Estimasi peluang tepat waktu dengan simulasi: ambil durasi acak berulang kali */
function monteCarlo(proyek, mode, crash, n = cfg.SAMPEL_MONTE_CARLO, rng = Math.random) {
  let tepat = 0;
  for (let i = 0; i < n; i++) {
    const d = {};
    for (const k of proyek.kegiatan) d[k.kode] = Math.max(1, k.sampel(mode, rng) - (crash[k.kode] || 0));
    if (proyek.totalDurasi(d) <= proyek.deadline + 1e-9) tepat++;
  }
  return tepat / n;
}

/**
 * "Konsultan": algoritma greedy yang menambah percepatan pada kegiatan kritis
 * dengan biaya per hari-terhemat terendah, sampai peluang >= target atau dana habis.
 * Juga mencoba pasangan kegiatan (untuk jalur kritis paralel).
 */
function sarankanCrash(proyek, mode) {
  const c = proyek.crashKosong();
  for (let iter = 0; iter < 300; iter++) {
    const d = proyek.durasiRencana(mode, c);
    const an = proyek.analisis(d);
    const { sigma } = proyek.jalurKritis(an, mode);
    if (proyek.peluangTepatWaktu(an.T, sigma) >= cfg.TARGET_PELUANG_SARAN) break;

    const kandidat = proyek.kegiatan
      .filter((k) => an.kritis.includes(k.kode) && c[k.kode] < k.maksCrash && d[k.kode] > 1)
      .map((k) => [k.kode]);
    const n = kandidat.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) kandidat.push([kandidat[a][0], kandidat[b][0]]);

    let terbaik = null;
    for (const paket of kandidat) {
      const c2 = { ...c };
      paket.forEach((x) => c2[x]++);
      if (proyek.biaya(c2) > proyek.dana) continue;
      const hemat = an.T - proyek.totalDurasi(proyek.durasiRencana(mode, c2));
      if (hemat < 1e-9) continue;
      const biayaPerHari = paket.reduce((s, x) => s + proyek.cari(x).biayaCrash, 0) / hemat;
      if (!terbaik || biayaPerHari < terbaik.biayaPerHari) terbaik = { paket, biayaPerHari };
    }
    if (!terbaik) break;
    terbaik.paket.forEach((x) => c[x]++);
  }
  return c;
}

module.exports = { analisisRencana, monteCarlo, sarankanCrash };
