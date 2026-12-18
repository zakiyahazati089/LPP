const express = require('express');
const c = require('../controllers/playerController');

const router = express.Router();

router.get('/', c.home);
router.post('/players', c.create);
router.get('/players/:id/edit', c.editForm);
router.post('/players/:id/update', c.update);
router.post('/players/:id/delete', c.remove);
router.get('/players/:id/levels', c.levels);

module.exports = router;
