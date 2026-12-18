const fs = require('fs').promises;
const path = require('path');
const Proyek = require('../classes/Proyek');

const FILE_SKENARIO = path.join(__dirname, '..', 'data', 'skenario.json');
let cache = null;

/** Membaca file skenario secara ASINKRON (fs.promises + async/await), lalu menyimpannya di cache. */
async function bacaSkenario() {
  if (!cache) {
    const teks = await fs.readFile(FILE_SKENARIO, 'utf8');
    cache = JSON.parse(teks);
  }
  return cache;
}

/** Semua level sebagai objek Proyek */
async function semuaLevel() {
  const data = await bacaSkenario();
  return data.level.map((l) => new Proyek(l, data.kejadian));
}

/** Satu level berdasarkan nomor (1..n); null bila tidak ada */
async function ambilLevel(nomor) {
  const data = await bacaSkenario();
  const l = data.level.find((x) => x.id === Number(nomor));
  return l ? new Proyek(l, data.kejadian) : null;
}

module.exports = { semuaLevel, ambilLevel, bacaSkenario };
