const test = require('node:test');
const assert = require('node:assert');
const { cdfNormal, betaSample, buatRng } = require('../services/statistikService');

test('cdfNormal: nilai baku', () => {
  assert.ok(Math.abs(cdfNormal(0) - 0.5) < 1e-6);
  assert.ok(Math.abs(cdfNormal(1.96) - 0.975) < 1e-3);
  assert.ok(Math.abs(cdfNormal(-1.96) - 0.025) < 1e-3);
});

test('betaSample: selalu di antara 0 dan 1 dan rata-ratanya mendekati a/(a+b)', () => {
  const rng = buatRng(42);
  let jumlah = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const x = betaSample(3, 5, rng);
    assert.ok(x > 0 && x < 1);
    jumlah += x;
  }
  assert.ok(Math.abs(jumlah / n - 3 / 8) < 0.02);
});
