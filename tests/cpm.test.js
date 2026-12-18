const test = require('node:test');
const assert = require('node:assert');
const Proyek = require('../classes/Proyek');
const { analisisRencana, sarankanCrash } = require('../services/cpmService');
const { jalankanProyek } = require('../services/simulasiService');
const { hitungSkor } = require('../services/skorService');
const { buatRng } = require('../services/statistikService');
const { semuaLevel, ambilLevel } = require('../services/skenarioService');

// Jaringan kecil: A(3) -> B(4) -> D(2) ; A -> C(2) -> D   => jalur kritis A-B-D = 9 hari
const kecil = () =>
  new Proyek({
    id: 99, nama: 'Uji', emoji: '🧪', risiko: 'rendah',
    deadline: 8, hadiah: 100, penalti: 10, dana: 10, peluangKejadian: 0,
    kegiatan: [
      { kode: 'A', nama: 'a', pred: [], a: 3, m: 3, b: 3, biayaCrash: 1, maksCrash: 1 },
      { kode: 'B', nama: 'b', pred: ['A'], a: 4, m: 4, b: 4, biayaCrash: 2, maksCrash: 2 },
      { kode: 'C', nama: 'c', pred: ['A'], a: 2, m: 2, b: 2, biayaCrash: 1, maksCrash: 1 },
      { kode: 'D', nama: 'd', pred: ['B', 'C'], a: 2, m: 2, b: 2, biayaCrash: 3, maksCrash: 1 }
    ]
  });

test('CPM: durasi, slack, dan jalur kritis', () => {
  const p = kecil();
  const an = p.analisis(p.durasiRencana('CPM', p.crashKosong()));
  assert.strictEqual(an.T, 9);
  assert.deepStrictEqual(an.kritis, ['A', 'B', 'D']);
  assert.strictEqual(an.slack.C, 2);
  assert.strictEqual(p.jalurKritis(an, 'CPM').jalur.join(''), 'ABD');
});

test('Crashing kegiatan kritis memperpendek proyek, non-kritis tidak', () => {
  const p = kecil();
  const dasar = p.totalDurasi(p.durasiRencana('CPM', p.crashKosong()));
  const crashB = { ...p.crashKosong(), B: 1 };
  const crashC = { ...p.crashKosong(), C: 1 };
  assert.strictEqual(p.totalDurasi(p.durasiRencana('CPM', crashB)), dasar - 1);
  assert.strictEqual(p.totalDurasi(p.durasiRencana('CPM', crashC)), dasar);
});

test('Peluang tepat waktu: CPM bernilai 0 atau 1, PERT di antara keduanya', () => {
  const p = kecil();
  assert.strictEqual(analisisRencana(p, 'CPM', {}).peluangRumus, 0); // 9 > 8
  const b = analisisRencana(p, 'CPM', { B: 1 });
  assert.strictEqual(b.peluangRumus, 1); // 8 <= 8
});

test('normalisasiCrash: dipotong ke batas dan menolak dana berlebih', () => {
  const p = kecil();
  assert.strictEqual(p.normalisasiCrash({ A: 99, Z: 5, B: -3 }).A, 1);
  assert.strictEqual(p.normalisasiCrash({ A: 99, Z: 5, B: -3 }).B, 0);
  p.dana = 1;
  assert.throws(() => p.normalisasiCrash({ B: 2 }), /dana/i);
});

test('Predecessor harus terdefinisi lebih dulu', () => {
  assert.throws(
    () => new Proyek({ id: 1, nama: 'x', emoji: '', risiko: '', deadline: 1, hadiah: 1, penalti: 1, dana: 1, peluangKejadian: 0,
      kegiatan: [{ kode: 'A', nama: 'a', pred: ['B'], a: 1, m: 1, b: 1, biayaCrash: 1, maksCrash: 1 }] }),
    /predecessor/
  );
});

test('Skor & bintang: tepat waktu hemat = 3 bintang, terlambat = 0', () => {
  const p = kecil();
  const hemat = hitungSkor(p, { T: 8, crash: { ...p.crashKosong(), B: 1 }, hint: 0, kritisRencana: ['A', 'B', 'D'] });
  assert.strictEqual(hemat.bintang, 3);        // 2 jt dari 10 jt = 20%
  assert.strictEqual(hemat.skor, 98);
  const telat = hitungSkor(p, { T: 10, crash: p.crashKosong(), hint: 0, kritisRencana: [] });
  assert.strictEqual(telat.bintang, 0);
  assert.strictEqual(telat.skor, 100 - 2 * 10);
});

test('Pemborosan dihitung dari crashing kegiatan non-kritis', () => {
  const p = kecil();
  const r = hitungSkor(p, { T: 9, crash: { ...p.crashKosong(), C: 1 }, hint: 0, kritisRencana: ['A', 'B', 'D'] });
  assert.strictEqual(r.boros, 1);
});

test('Simulasi: mode CPM deterministik dan tanpa kejadian', () => {
  const p = kecil();
  const h = jalankanProyek(p, 'CPM', p.crashKosong(), buatRng(1));
  assert.strictEqual(h.T, 9);
  assert.strictEqual(h.kejadian.length, 0);
});

test('Skenario JSON terbaca (async) dan semua level valid', async () => {
  const semua = await semuaLevel();
  assert.strictEqual(semua.length, 3);
  assert.strictEqual(await ambilLevel(99), null);
  for (const lv of semua) {
    const an = lv.analisis(lv.durasiRencana('CPM', lv.crashKosong()));
    assert.ok(an.T > 0);
    assert.ok(an.kritis.length > 0);
  }
});

test('Konsultan: saran tidak melebihi dana dan tidak memperburuk durasi', async () => {
  for (const lv of await semuaLevel()) {
    const c = sarankanCrash(lv, 'PERT');
    assert.ok(lv.biaya(c) <= lv.dana);
    const sebelum = lv.totalDurasi(lv.durasiRencana('PERT', lv.crashKosong()));
    const sesudah = lv.totalDurasi(lv.durasiRencana('PERT', c));
    assert.ok(sesudah <= sebelum);
  }
});
