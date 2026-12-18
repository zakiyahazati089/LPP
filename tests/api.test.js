// Uji integrasi: server Express + database SQLite sementara (in-memory file)
process.env.DB_FILE = ':memory:';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const app = require('../app');
const { sequelize, Player } = require('../models');

let server, base, pemain;

test.before(async () => {
  await sequelize.sync({ force: true });
  pemain = await Player.create({ nama: 'Tester' });
  await new Promise((ok) => { server = http.createServer(app).listen(0, ok); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await sequelize.close(); });

const post = (url, body) =>
  fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('GET / menampilkan beranda', async () => {
  const r = await fetch(base + '/');
  assert.strictEqual(r.status, 200);
  assert.match(await r.text(), /Proyek Rush/);
});

test('CRUD pemain: tambah, nama duplikat ditolak, ubah, hapus', async () => {
  const form = (o) => ({ method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });
  await fetch(base + '/players', form({ nama: 'Budi' }));
  assert.ok(await Player.findOne({ where: { nama: 'Budi' } }));
  const dup = await fetch(base + '/players', form({ nama: 'Budi' }));
  assert.match(dup.headers.get('location'), /galat/);
  const budi = await Player.findOne({ where: { nama: 'Budi' } });
  await fetch(base + `/players/${budi.id}/update`, form({ nama: 'Budi2' }));
  assert.ok(await Player.findOne({ where: { nama: 'Budi2' } }));
  await fetch(base + `/players/${budi.id}/delete`, form({}));
  assert.strictEqual(await Player.findByPk(budi.id), null);
});

test('POST /simulation/analyze mengembalikan analisis', async () => {
  const r = await post('/simulation/analyze', { level: 1, mode: 'CPM', crash: {} });
  assert.strictEqual(r.status, 200);
  const j = await r.json();
  assert.ok(j.T > 0 && Array.isArray(j.kritis) && j.jalurKritis.length > 0);
  assert.strictEqual(j.danaSisa, 40);
});

test('Analisis menolak biaya melebihi dana (400) dan level tak dikenal (404)', async () => {
  const r = await post('/simulation/analyze', { level: 1, mode: 'CPM', crash: { B: 3, C: 4, G: 3, E: 2 } });
  assert.strictEqual(r.status, 400);
  assert.ok((await r.json()).error);
  assert.strictEqual((await post('/simulation/analyze', { level: 77, crash: {} })).status, 404);
});

test('Level 2 terkunci sebelum level 1 lulus', async () => {
  const r = await post('/simulation/run', { playerId: pemain.id, level: 2, mode: 'CPM', crash: {} });
  assert.strictEqual(r.status, 403);
});

test('POST /simulation/run menyimpan log dan halaman hasil dapat dibuka', async () => {
  const saran = await (await post('/simulation/suggest', { level: 1, mode: 'CPM' })).json();
  const r = await post('/simulation/run', { playerId: pemain.id, level: 1, mode: 'CPM', crash: saran.crash, hint: 1 });
  assert.strictEqual(r.status, 200);
  const j = await r.json();
  assert.ok(j.logId && typeof j.skor === 'number');
  const hal = await fetch(base + `/simulation/results/${j.logId}`);
  assert.strictEqual(hal.status, 200);
  assert.match(await hal.text(), /Skor/);
  const levels = await fetch(base + `/players/${pemain.id}/levels`);
  assert.strictEqual(levels.status, 200);
  const sim = await fetch(base + `/simulation/level/1?player=${pemain.id}&mode=CPM`);
  assert.strictEqual(sim.status, 200);
});
