const { Player, SimulationLog } = require('../models');
const cfg = require('../config/game');
const { ambilLevel } = require('../services/skenarioService');
const { analisisRencana, sarankanCrash } = require('../services/cpmService');
const { jalankanProyek } = require('../services/simulasiService');
const { hitungSkor } = require('../services/skorService');
const { bintangPerLevel, levelTerbuka } = require('../services/progresService');

const bacaMode = (m) => (m === cfg.MODE.CPM ? cfg.MODE.CPM : cfg.MODE.PERT);

function galat(status, pesan) {
  const err = new Error(pesan);
  err.status = status;
  return err;
}

async function levelAtauError(nomor) {
  const proyek = await ambilLevel(nomor);
  if (!proyek) throw galat(404, 'Level tidak ditemukan.');
  return proyek;
}

// GET /simulation/level/:level?player=ID&mode=PERT  -> halaman permainan
exports.tampil = async (req, res) => {
  const proyek = await levelAtauError(req.params.level);
  const player = await Player.findByPk(req.query.player);
  if (!player) return res.redirect('/?galat=' + encodeURIComponent('Pilih pemain dulu sebelum bermain.'));
  const bintang = await bintangPerLevel(player.id);
  if (!levelTerbuka(proyek.id, bintang)) {
    return res.redirect(`/players/${player.id}/levels`);
  }
  const mode = bacaMode(req.query.mode);
  const data = { level: proyek.ringkasan(), mode, playerId: player.id, biayaKonsultan: cfg.BIAYA_KONSULTAN };
  res.render('simulation', { title: proyek.nama, player, proyek: proyek.ringkasan(), mode, data });
};

// POST /simulation/analyze  (JSON)  -> analisis CPM/PERT untuk rencana percepatan
exports.analisis = async (req, res) => {
  const proyek = await levelAtauError(req.body.level);
  res.json(analisisRencana(proyek, bacaMode(req.body.mode), req.body.crash));
};

// POST /simulation/suggest  (JSON)  -> saran konsultan
exports.saran = async (req, res) => {
  const proyek = await levelAtauError(req.body.level);
  res.json({ crash: sarankanCrash(proyek, bacaMode(req.body.mode)) });
};

// POST /simulation/run  (JSON)  -> jalankan proyek, simpan log ke database
exports.jalankan = async (req, res) => {
  const proyek = await levelAtauError(req.body.level);
  const player = await Player.findByPk(req.body.playerId);
  if (!player) throw galat(404, 'Pemain tidak ditemukan.');
  const bintang = await bintangPerLevel(player.id);
  if (!levelTerbuka(proyek.id, bintang)) throw galat(403, 'Level ini masih terkunci.');

  const mode = bacaMode(req.body.mode);
  const crash = proyek.normalisasiCrash(req.body.crash);
  const hint = Math.min(20, Math.max(0, Math.floor(Number(req.body.hint) || 0)));

  const rencana = analisisRencana(proyek, mode, crash);
  const hasil = jalankanProyek(proyek, mode, crash);
  const nilai = hitungSkor(proyek, { T: hasil.T, crash, hint, kritisRencana: rencana.kritis });

  const log = await SimulationLog.create({
    PlayerId: player.id,
    level: proyek.id,
    namaLevel: proyek.nama,
    mode,
    deadline: proyek.deadline,
    durasiSelesai: hasil.T,
    keterlambatan: nilai.telat,
    biayaCrashing: nilai.biaya,
    pakaiKonsultan: hint,
    skor: nilai.skor,
    bintang: nilai.bintang,
    pelajaran: nilai.pelajaran,
    kejadian: hasil.kejadian,
    rencanaCrash: crash
  });

  res.json({
    logId: log.id,
    durasi: hasil.durasi,
    ES: hasil.ES,
    EF: hasil.EF,
    T: hasil.T,
    kritis: hasil.kritis,
    kejadian: hasil.kejadian,
    telat: nilai.telat,
    skor: nilai.skor,
    bintang: nilai.bintang
  });
};

// GET /simulation/results/:id  -> halaman hasil
exports.hasil = async (req, res) => {
  const log = await SimulationLog.findByPk(req.params.id, { include: Player });
  if (!log) throw galat(404, 'Hasil simulasi tidak ditemukan.');
  const proyek = await ambilLevel(log.level);
  const riwayat = await SimulationLog.findAll({
    where: { PlayerId: log.PlayerId },
    order: [['createdAt', 'DESC']],
    limit: 10
  });
  const bintang = await bintangPerLevel(log.PlayerId);
  const adaLevelBerikut = proyek && (await ambilLevel(log.level + 1)) && (bintang[log.level] || 0) >= 1;
  const rincian = proyek
    ? proyek.kegiatan
        .filter((k) => log.rencanaCrash && log.rencanaCrash[k.kode] > 0)
        .map((k) => ({ kode: k.kode, nama: k.nama, hari: log.rencanaCrash[k.kode], biaya: log.rencanaCrash[k.kode] * k.biayaCrash }))
    : [];
  res.render('results', {
    title: 'Hasil Simulasi',
    log,
    hadiah: proyek ? proyek.hadiah : 0,
    penalti: proyek ? proyek.penalti : 0,
    rincian,
    riwayat,
    levelBerikut: adaLevelBerikut ? log.level + 1 : null,
    konsultan: cfg.BIAYA_KONSULTAN
  });
};

// POST /simulation/logs/:id/delete -> hapus satu riwayat
exports.hapusLog = async (req, res) => {
  const log = await SimulationLog.findByPk(req.params.id);
  if (log) {
    const pid = log.PlayerId;
    await log.destroy();
    return res.redirect(`/players/${pid}/levels`);
  }
  res.redirect('/');
};
