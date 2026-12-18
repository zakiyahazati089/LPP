/**
 * Kelas induk (superclass) untuk semua objek di dunia proyek.
 * Diturunkan menjadi Kegiatan dan KejadianAcak (konsep INHERITANCE).
 */
class EntitasProyek {
  constructor(kode, nama) {
    if (new.target === EntitasProyek) {
      throw new TypeError('EntitasProyek adalah kelas abstrak, gunakan turunannya.');
    }
    this.kode = kode;
    this.nama = nama;
  }

  // Dioverride oleh kelas turunan (POLYMORPHISM)
  deskripsi() {
    return `${this.kode} - ${this.nama}`;
  }

  toJSON() {
    return { ...this };
  }
}

module.exports = EntitasProyek;
