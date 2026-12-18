/**
 * Fungsi statistik murni (tanpa state) untuk perhitungan PERT.
 * Semua fungsi acak menerima `rng` supaya bisa diuji secara deterministik.
 */

/** Fungsi error (aproksimasi Abramowitz-Stegun) */
function erf(x) {
  const s = Math.sign(x);
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-x * x);
  return s * y;
}

/** CDF distribusi normal baku: P(Z <= z) */
function cdfNormal(z) {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Bilangan acak normal baku (Box-Muller) */
function randn(rng = Math.random) {
  return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

/** Sampel Gamma(k, 1) memakai metode Marsaglia-Tsang (k >= 1) */
function gammaSample(k, rng = Math.random) {
  const d = k - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x;
    let v;
    do {
      x = randn(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v ** 3;
    const u = rng();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
}

/** Sampel Beta(a, b) lewat dua sampel Gamma */
function betaSample(a, b, rng = Math.random) {
  const x = gammaSample(a, rng);
  const y = gammaSample(b, rng);
  return x / (x + y);
}

/** Pembuat RNG deterministik (mulberry32) khusus untuk pengujian */
function buatRng(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

module.exports = { erf, cdfNormal, randn, gammaSample, betaSample, buatRng };
