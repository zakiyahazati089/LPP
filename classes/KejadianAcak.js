const EntitasProyek = require('./EntitasProyek');

/** Kejadian tak terduga (hujan, material telat, dst). delta > 0 = menambah hari, delta < 0 = menghemat hari. */
class KejadianAcak extends EntitasProyek {
  constructor({ kode, nama, delta }) {
    super(kode, nama);
    this.delta = delta;
  }

  get buruk() {
    return this.delta > 0;
  }

  deskripsi() {
    return `${this.nama} (${this.delta > 0 ? '+' : ''}${this.delta} hari)`;
  }
}

module.exports = KejadianAcak;
