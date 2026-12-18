const { fn, col } = require('sequelize');
const { SimulationLog } = require('../models');

/** Bintang terbaik pemain di tiap level, contoh: { 1: 3, 2: 1 } */
async function bintangPerLevel(playerId) {
  const baris = await SimulationLog.findAll({
    attributes: ['level', [fn('MAX', col('bintang')), 'terbaik']],
    where: { PlayerId: playerId },
    group: ['level'],
    raw: true
  });
  return Object.fromEntries(baris.map((b) => [b.level, Number(b.terbaik)]));
}

/** Level 1 selalu terbuka; level berikutnya butuh >= 1 bintang di level sebelumnya */
function levelTerbuka(nomor, bintang) {
  return nomor === 1 || (bintang[nomor - 1] || 0) >= 1;
}

module.exports = { bintangPerLevel, levelTerbuka };
