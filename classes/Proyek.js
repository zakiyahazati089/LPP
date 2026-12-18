const Kegiatan = require('./Kegiatan');
const KejadianAcak = require('./KejadianAcak');
const { cdfNormal } = require('../services/statistikService');

const EPS = 1e-9;

/**
 * Representasi satu level/proyek: kumpulan kegiatan + aturan permainan.
 * Berisi algoritma jaringan kerja: Forward Pass, Backward Pass, Slack,
 * Jalur Kritis, dan peluang tepat waktu (PERT).
 */
class Proyek {
  constructor(data, daftarKejadian = []) {
    this.id = data.id;
    this.nama = data.nama;
    this.emoji = data.emoji;
    this.risiko = data.risiko;
    this.deadline = data.deadline;
    this.hadiah = data.hadiah;
    this.penalti = data.penalti;
    this.dana = data.dana;
    this.peluangKejadian = data.peluangKejadian;
    this.kegiatan = data.kegiatan.map((k) => new Kegiatan(k));
    this.kejadian = daftarKejadian.map((e) => new KejadianAcak(e));
    this._validasiJaringan();
  }

  /** Predecessor harus terdaftar lebih dulu (urutan topologis) agar forward pass benar. */
  _validasiJaringan() {
    const terlihat = new Set();
    for (const k of this.kegiatan) {
      for (const p of k.pred) {
        if (!terlihat.has(p)) {
          throw new Error(`Kegiatan ${k.kode}: predecessor "${p}" belum didefinisikan sebelumnya.`);
        }
      }
      terlihat.add(k.kode);
    }
  }

  cari(kode) {
    return this.kegiatan.find((k) => k.kode === kode);
  }

  crashKosong() {
    return Object.fromEntries(this.kegiatan.map((k) => [k.kode, 0]));
  }

  /**
   * Membersihkan input percepatan dari klien: hanya kode valid, bilangan bulat,
   * 0..maksCrash. Melempar error jika total biaya melebihi dana.
   */
  normalisasiCrash(input = {}) {
    const hasil = this.crashKosong();
    for (const k of this.kegiatan) {
      const n = Math.floor(Number(input[k.kode]) || 0);
      hasil[k.kode] = Math.min(k.maksCrash, Math.max(0, n));
    }
    if (this.biaya(hasil) > this.dana) {
      const err = new Error('Biaya percepatan melebihi dana yang tersedia.');
      err.status = 400;
      throw err;
    }
    return hasil;
  }

  /** Durasi rencana tiap kegiatan setelah dipercepat */
  durasiRencana(mode, crash) {
    return Object.fromEntries(this.kegiatan.map((k) => [k.kode, k.durasiRencana(mode, crash[k.kode] || 0)]));
  }

  biaya(crash) {
    return this.kegiatan.reduce((s, k) => s + (crash[k.kode] || 0) * k.biayaCrash, 0);
  }

  /** Forward pass saja: mengembalikan total durasi proyek */
  totalDurasi(d) {
    const EF = {};
    for (const k of this.kegiatan) {
      EF[k.kode] = Math.max(0, ...k.pred.map((p) => EF[p])) + d[k.kode];
    }
    return Math.max(...Object.values(EF));
  }

  /** Forward + backward pass: ES, EF, LS, LF, slack, durasi proyek (T) dan kegiatan kritis */
  analisis(d) {
    const ES = {}, EF = {}, LS = {}, LF = {}, slack = {};
    for (const k of this.kegiatan) {
      ES[k.kode] = Math.max(0, ...k.pred.map((p) => EF[p]));
      EF[k.kode] = ES[k.kode] + d[k.kode];
    }
    const T = Math.max(...Object.values(EF));
    for (const k of [...this.kegiatan].reverse()) {
      const suksesor = this.kegiatan.filter((s) => s.pred.includes(k.kode));
      LF[k.kode] = suksesor.length ? Math.min(...suksesor.map((s) => LS[s.kode])) : T;
      LS[k.kode] = LF[k.kode] - d[k.kode];
      slack[k.kode] = LS[k.kode] - ES[k.kode];
    }
    const kritis = this.kegiatan.filter((k) => slack[k.kode] < EPS).map((k) => k.kode);
    return { ES, EF, LS, LF, slack, T, kritis };
  }

  /**
   * Mencari jalur kritis. Bila ada beberapa jalur kritis, dipilih yang
   * variansnya terbesar (standar praktik PERT). Mengembalikan kode kegiatan dan sigma.
   */
  jalurKritis(an, mode) {
    const kritis = new Set(an.kritis);
    const semua = [];
    const dfs = (k, jejak) => {
      const jalur = [...jejak, k];
      const lanjut = this.kegiatan.filter(
        (s) => kritis.has(s.kode) && s.pred.includes(k.kode) && Math.abs(an.ES[s.kode] - an.EF[k.kode]) < EPS
      );
      if (lanjut.length) lanjut.forEach((s) => dfs(s, jalur));
      else semua.push(jalur);
    };
    this.kegiatan.filter((k) => kritis.has(k.kode) && an.ES[k.kode] < EPS).forEach((k) => dfs(k, []));
    const v = (jalur) => jalur.reduce((s, k) => s + k.varians(mode), 0);
    semua.sort((x, y) => v(y) - v(x));
    const terbaik = semua[0] || [];
    return { jalur: terbaik.map((k) => k.kode), sigma: Math.sqrt(v(terbaik)) };
  }

  /** P(selesai <= deadline) dengan pendekatan distribusi normal */
  peluangTepatWaktu(T, sigma) {
    if (sigma === 0) return T <= this.deadline + EPS ? 1 : 0;
    return cdfNormal((this.deadline - T) / sigma);
  }

  /** Ringkasan yang dikirim ke klien (estimasi a, m, b tidak dikirim) */
  ringkasan() {
    return {
      id: this.id,
      nama: this.nama,
      emoji: this.emoji,
      risiko: this.risiko,
      deadline: this.deadline,
      hadiah: this.hadiah,
      penalti: this.penalti,
      dana: this.dana,
      kegiatan: this.kegiatan.map((k) => ({
        kode: k.kode,
        nama: k.nama,
        pred: k.pred,
        biayaCrash: k.biayaCrash,
        maksCrash: k.maksCrash
      }))
    };
  }
}

module.exports = Proyek;
