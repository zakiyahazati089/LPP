const EntitasProyek = require('./EntitasProyek');
const { betaSample } = require('../services/statistikService');

/**
 * Satu kegiatan dalam jaringan proyek.
 * Memiliki tiga estimasi waktu (a = optimis, m = paling mungkin, b = pesimis)
 * serta data biaya percepatan (crashing).
 */
class Kegiatan extends EntitasProyek {
  constructor({ kode, nama, pred = [], a, m, b, biayaCrash, maksCrash }) {
    super(kode, nama);
    this.pred = pred;
    this.a = a;
    this.m = m;
    this.b = b;
    this.biayaCrash = biayaCrash; // juta rupiah per hari
    this.maksCrash = maksCrash;   // maksimum hari yang bisa dipercepat
  }

  /** Durasi harapan: CPM memakai m, PERT memakai (a + 4m + b) / 6 */
  te(mode) {
    return mode === 'CPM' ? this.m : (this.a + 4 * this.m + this.b) / 6;
  }

  /** Varians durasi: ((b - a) / 6)^2, nol untuk CPM */
  varians(mode) {
    return mode === 'CPM' ? 0 : ((this.b - this.a) / 6) ** 2;
  }

  /** Durasi rencana setelah dipercepat sebanyak `crash` hari (minimal 1 hari) */
  durasiRencana(mode, crash = 0) {
    return Math.max(1, this.te(mode) - crash);
  }

  /** Durasi acak (realisasi) berdistribusi Beta-PERT, dipakai saat proyek dijalankan */
  sampel(mode, rng = Math.random) {
    if (mode === 'CPM' || this.b === this.a) return this.m;
    const r = this.b - this.a;
    const alpha = 1 + (4 * (this.m - this.a)) / r;
    const beta = 1 + (4 * (this.b - this.m)) / r;
    return this.a + r * betaSample(alpha, beta, rng);
  }

  deskripsi() {
    return `${super.deskripsi()} (a=${this.a}, m=${this.m}, b=${this.b})`;
  }
}

module.exports = Kegiatan;
