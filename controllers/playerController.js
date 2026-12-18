const { Player, SimulationLog } = require('../models');
const { semuaLevel } = require('../services/skenarioService');
const { bintangPerLevel, levelTerbuka } = require('../services/progresService');

function pesanError(err) {
  if (err.errors && err.errors.length) return err.errors.map((e) => e.message).join(' ');
  return err.message;
}

// GET /  -> beranda: daftar pemain (READ) + form tambah (CREATE) + papan skor
exports.home = async (req, res) => {
  const players = await Player.findAll({ order: [['nama', 'ASC']] });
  const papan = await SimulationLog.findAll({
    where: { bintang: [1, 2, 3] },
    include: Player,
    order: [['skor', 'DESC']],
    limit: 10
  });
  res.render('home', { title: 'Beranda', players, papan, pesan: req.query.pesan || null, galat: req.query.galat || null });
};

// POST /players  -> CREATE
exports.create = async (req, res) => {
  try {
    await Player.create({ nama: (req.body.nama || '').trim() });
    res.redirect('/?pesan=' + encodeURIComponent('Pemain berhasil ditambahkan.'));
  } catch (err) {
    res.redirect('/?galat=' + encodeURIComponent(pesanError(err)));
  }
};

// GET /players/:id/edit  -> form UPDATE
exports.editForm = async (req, res) => {
  const player = await Player.findByPk(req.params.id);
  if (!player) return res.redirect('/?galat=' + encodeURIComponent('Pemain tidak ditemukan.'));
  res.render('edit-player', { title: 'Ubah Pemain', player, galat: req.query.galat || null });
};

// POST /players/:id/update  -> UPDATE
exports.update = async (req, res) => {
  const player = await Player.findByPk(req.params.id);
  if (!player) return res.redirect('/?galat=' + encodeURIComponent('Pemain tidak ditemukan.'));
  try {
    player.nama = (req.body.nama || '').trim();
    await player.save();
    res.redirect('/?pesan=' + encodeURIComponent('Nama pemain diperbarui.'));
  } catch (err) {
    res.redirect(`/players/${player.id}/edit?galat=` + encodeURIComponent(pesanError(err)));
  }
};

// POST /players/:id/delete  -> DELETE (riwayat ikut terhapus lewat CASCADE)
exports.remove = async (req, res) => {
  await Player.destroy({ where: { id: req.params.id } });
  res.redirect('/?pesan=' + encodeURIComponent('Pemain dihapus beserta riwayatnya.'));
};

// GET /players/:id/levels  -> pilih level & mode
exports.levels = async (req, res) => {
  const player = await Player.findByPk(req.params.id);
  if (!player) return res.redirect('/?galat=' + encodeURIComponent('Pemain tidak ditemukan.'));
  const [daftar, bintang] = await Promise.all([semuaLevel(), bintangPerLevel(player.id)]);
  const level = daftar.map((p) => ({
    ...p.ringkasan(),
    bintang: bintang[p.id] || 0,
    terbuka: levelTerbuka(p.id, bintang)
  }));
  const total = Object.values(bintang).reduce((a, b) => a + b, 0);
  res.render('levels', { title: 'Pilih Level', player, level, total, maksBintang: daftar.length * 3 });
};
