const express = require('express');
const c = require('../controllers/simController');

const router = express.Router();

router.get('/level/:level', c.tampil);
router.post('/analyze', c.analisis);
router.post('/suggest', c.saran);
router.post('/run', c.jalankan);
router.get('/results/:id', c.hasil);
router.post('/logs/:id/delete', c.hapusLog);

module.exports = router;
