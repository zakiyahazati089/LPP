/**
 * Sisi klien halaman simulasi.
 * - Perhitungan (CPM/PERT, Monte Carlo, skor) dikerjakan SERVER lewat fetch().
 * - File ini hanya mengurus tampilan: Gantt, tombol +/-, dan animasi kanvas.
 */
(() => {
  'use strict';

  const DATA = JSON.parse(document.getElementById('data-sim').textContent);
  const L = DATA.level;
  const K = L.kegiatan;
  const MODE = DATA.mode;
  const $ = (id) => document.getElementById(id);
  const f1 = (x) => Number(x).toFixed(1).replace('.', ',');
  const pc = (x) => Math.round(x * 100) + '%';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let crash = Object.fromEntries(K.map((k) => [k.kode, 0]));
  let hint = 0;
  let busy = false;
  let sound = true;
  let plan = null;            // hasil analisis terakhir dari server
  let maxDay = L.deadline + 12;
  let reqId = 0;

  const biaya = () => K.reduce((s, k) => s + crash[k.kode] * k.biayaCrash, 0);

  // ---------- komunikasi dengan server ----------
  async function api(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'Permintaan gagal.');
    return json;
  }

  // ---------- suara & efek ----------
  let ac;
  function beep(f, t = 0.1, type = 'square') {
    if (!sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + t);
    } catch (e) { /* audio tidak tersedia */ }
  }
  function toast(teks) {
    const e = $('toast');
    e.textContent = teks;
    e.classList.add('on');
    clearTimeout(e._t);
    e._t = setTimeout(() => e.classList.remove('on'), 1800);
  }
  function confetti() {
    for (let i = 0; i < 36; i++) {
      const s = document.createElement('span');
      s.className = 'conf';
      s.textContent = ['🎉', '⭐', '🎊', '✨'][i % 4];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 3600);
    }
  }

  // ---------- tampilan: Gantt ----------
  function barisGantt(an, d, jalan) {
    const kr = new Set(an.kritis);
    return (
      `<div class="dl" style="--p:${L.deadline / maxDay}"></div><div class="cur" id="cur"></div>` +
      K.map((k) => {
        const kontrol = jalan
          ? ''
          : `<button class="btn btn-sm btn-secondary py-0 px-2" data-adj="${k.kode}" data-v="-1">−</button>
             <b id="n_${k.kode}">${crash[k.kode]}</b>/${k.maksCrash}
             <button class="btn btn-sm btn-rush py-0 px-2" data-adj="${k.kode}" data-v="1">+</button>
             <small class="text-muted">${k.biayaCrash}jt</small>`;
        return `<div class="gr">
          <div><b>${k.kode}</b> ${esc(k.nama)}</div>
          <div>${kontrol}</div>
          <div class="gt"><div class="bar ${kr.has(k.kode) ? 'kr' : ''}" id="b_${k.kode}"
               style="left:${(an.ES[k.kode] / maxDay) * 100}%;width:${(d[k.kode] / maxDay) * 100}%">
            <i id="f_${k.kode}"></i><span>${f1(d[k.kode])}h</span></div></div>
        </div>`;
      }).join('')
    );
  }

  function tampilkanRencana() {
    if (!plan) return;
    $('gantt').innerHTML = barisGantt(plan, plan.durasi, false);
    const sisa = L.dana - biaya();
    $('dana').textContent = `${sisa} / ${L.dana} jt`;
    $('danaBar').style.width = (sisa / L.dana) * 100 + '%';
    $('peluang').textContent = pc(plan.peluangMC);
    $('peluangRumus').textContent = ` (rumus PERT: ${pc(plan.peluangRumus)} · durasi harapan ${f1(plan.T)} hari)`;
    const bar = $('peluangBar');
    bar.style.width = plan.peluangMC * 100 + '%';
    bar.style.background = plan.peluangMC < 0.4 ? '#dc2626' : plan.peluangMC < 0.75 ? '#f59e0b' : '#16a34a';
    $('tip').textContent = plan.tip;
    $('analis').innerHTML =
      `<p>Jalur kritis: <b>${plan.jalurKritis.join(' → ')}</b> · σ = ${f1(plan.sigma)} · T = ${f1(plan.T)} hari</p>` +
      `<table class="table table-sm"><tr><th>Kode</th><th>te</th><th>ES</th><th>EF</th><th>LS</th><th>LF</th><th>Slack</th></tr>` +
      K.map((k) => `<tr><td>${k.kode}</td><td>${f1(plan.durasi[k.kode])}</td><td>${f1(plan.ES[k.kode])}</td><td>${f1(plan.EF[k.kode])}</td><td>${f1(plan.LS[k.kode])}</td><td>${f1(plan.LF[k.kode])}</td><td>${f1(plan.slack[k.kode])}</td></tr>`).join('') +
      '</table>';
  }

  async function refresh() {
    const id = ++reqId;
    try {
      const r = await api('/simulation/analyze', { level: L.id, mode: MODE, crash });
      if (id !== reqId) return; // jawaban usang, abaikan
      plan = r;
      maxDay = Math.max(maxDay, r.T + 3);
      tampilkanRencana();
    } catch (e) {
      toast('❌ ' + e.message);
    }
  }

  function ubah(kode, v) {
    if (busy) return;
    const k = K.find((x) => x.kode === kode);
    const n = crash[kode] + v;
    if (n < 0 || n > k.maksCrash) return;
    if (v > 0 && biaya() + k.biayaCrash > L.dana) {
      beep(140, 0.15, 'sawtooth');
      const kotak = $('dana').parentNode;
      kotak.classList.add('shake');
      setTimeout(() => kotak.classList.remove('shake'), 300);
      toast('💸 Dana habis!');
      return;
    }
    crash[kode] = n;
    beep(v > 0 ? 600 : 400, 0.05);
    const el = $('n_' + kode);
    if (el) el.textContent = n;
    $('dana').textContent = `${L.dana - biaya()} / ${L.dana} jt`;
    refresh();
    cipratan(kode, v > 0 ? '⚡' : '💨');
  }

  // ---------- mesin animasi kanvas ----------
  const cv = $('cv');
  const cx = cv.getContext('2d');
  const CW = 900, CH = 400, GY = 345;
  const PAL = ['#f97316', '#eab308', '#22c55e', '#06b6d4', '#6366f1', '#d946ef', '#ef4444', '#14b8a6', '#84cc16', '#f43f5e'];
  const baru = () => ({ m: 'idle', day: 0, t: 0, dt: 0.016, spd: 5, an: null, d: null, kr: null, ev: [], px: [], drops: [], flash: 0, cx: 690, cy: 150, endT: 0, shown: false, late: false, logId: null });
  let S = baru();
  let BL = {};
  let last = 0;

  function susunBlok() {
    const lv = {};
    K.forEach((k) => { lv[k.kode] = k.pred.length ? 1 + Math.max(...k.pred.map((p) => lv[p])) : 0; });
    const n = Math.max(...Object.values(lv)) + 1;
    const h = Math.min(42, 270 / n);
    BL = {};
    for (let i = 0; i < n; i++) {
      const it = K.filter((k) => lv[k.kode] === i);
      const w = Math.min(150, 400 / it.length);
      it.forEach((k, j) => {
        BL[k.kode] = { x: 200 + (400 - w * it.length) / 2 + j * w, y: GY - (i + 1) * h, w: w - 3, h: h - 2, i: K.indexOf(k) };
      });
    }
  }

  const prog = (kode) => (S.an ? Math.min(1, Math.max(0, (S.day - S.an.ES[kode]) / S.d[kode])) : 0);
  const efek = (kata) => (S.an ? S.ev.find((e) => e.teks.includes(kata) && S.day >= S.an.ES[e.kode] && S.day < S.an.EF[e.kode]) : null);
  const bonus = () => (S.an ? S.ev.find((e) => e.delta < 0 && S.day >= S.an.ES[e.kode] && S.day < S.an.EF[e.kode]) : null);

  function cipratan(kode, e) {
    const b = BL[kode];
    if (!b) return;
    for (let i = 0; i < 7; i++) S.px.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vx: (Math.random() - 0.5) * 140, vy: -70 - Math.random() * 70, life: 0.9, e, g: 90 });
  }
  function kembangApi() {
    const x = 150 + Math.random() * 600, y = 60 + Math.random() * 140;
    const c = ['#f43f5e', '#facc15', '#22c55e', '#38bdf8', '#e879f9'][Math.floor(Math.random() * 5)];
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * 6.283, v = 80 + Math.random() * 90;
      S.px.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2, c, r: 3, g: 120 });
    }
    beep(300 + Math.random() * 400, 0.15, 'triangle');
  }

  function gerak() {
    $('cur').style.setProperty('--p', S.day / maxDay);
    K.forEach((k) => {
      const p = prog(k.kode);
      const f = $('f_' + k.kode);
      if (f) f.style.width = p * 100 + '%';
      if (p >= 1 && $('b_' + k.kode)) $('b_' + k.kode).classList.add('done');
    });
    S.ev.forEach((e) => {
      if (!e.s && S.day >= S.an.ES[e.kode]) {
        e.s = true;
        toast(e.teks);
        beep(e.delta > 0 ? 200 : 800, 0.3, 'triangle');
      }
    });
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    S.t += dt;
    S.dt = dt;
    if (S.m === 'run') {
      S.day += S.spd * dt;
      gerak();
      if (S.day >= S.an.T) {
        S.day = S.an.T;
        gerak();
        S.m = 'end';
        beep(S.late ? 150 : 880, 0.4, 'triangle');
      }
    } else if (S.m === 'end') {
      S.endT += dt;
      if (!S.late && S.endT < 3.2 && Math.random() < 0.1) kembangApi();
      if (S.endT > 2.6 && !S.shown) {
        S.shown = true;
        if (!S.late) confetti();
        $('btnLewati').hidden = true;
        $('btnHasil').hidden = false;
        $('btnHasil').href = '/simulation/results/' + S.logId;
      }
      if (S.endT > 7) window.location.href = '/simulation/results/' + S.logId;
    }
    try { gambar(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }

  function gambar() {
    if (!plan) return;
    const c = cx, t = S.t, dt = S.dt;
    c.textAlign = 'left';
    const g = c.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(1, '#e0f2fe');
    c.fillStyle = g;
    c.fillRect(0, 0, CW, CH);
    const u = S.day / L.deadline;
    if (u > 0.75) { c.fillStyle = `rgba(251,146,60,${Math.min(0.4, (u - 0.75) * 1.2)})`; c.fillRect(0, 0, CW, CH); }
    const hujan = efek('Hujan');
    if (hujan) { c.fillStyle = 'rgba(30,41,59,.45)'; c.fillRect(0, 0, CW, CH); }
    const sp = Math.min(1, S.day / (L.deadline * 1.1));
    c.font = '38px serif';
    c.fillText(hujan ? '🌫️' : '☀️', 70 + sp * 700, 80 - Math.sin(sp * Math.PI) * 45);
    for (let i = 0; i < 4; i++) c.fillText('☁️', ((i * 270 + t * (12 + i * 5)) % 1150) - 120, 45 + i * 24);
    c.fillStyle = '#4ade80'; c.fillRect(0, GY, CW, CH - GY);
    c.fillStyle = '#4b5563'; c.fillRect(0, GY + 24, CW, 34);
    c.fillStyle = '#fde68a';
    for (let x = -((t * 40) % 60); x < CW; x += 60) c.fillRect(x, GY + 40, 28, 4);
    c.font = '30px serif';
    if (efek('telat')) {
      c.fillText('🚚', 120 + Math.sin(t * 6) * 2, GY + 54);
      c.font = 'bold 13px system-ui'; c.fillStyle = '#111';
      c.fillText('⏳ material telat...', 70, GY + 18);
    } else c.fillText('🚚', ((t * 70) % 1100) - 120, GY + 54);

    // blok bangunan
    const kr = S.an ? S.kr : new Set(plan.kritis);
    K.forEach((k) => {
      const b = BL[k.kode];
      if (!b) return;
      const p = prog(k.kode), col = PAL[b.i % PAL.length];
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(b.x, b.y, b.w, b.h);
      c.setLineDash([5, 4]); c.strokeStyle = '#64748b'; c.lineWidth = 1.5; c.strokeRect(b.x, b.y, b.w, b.h); c.setLineDash([]);
      if (p > 0) {
        c.fillStyle = col; c.fillRect(b.x, b.y + b.h * (1 - p), b.w, b.h * p);
        c.fillStyle = 'rgba(0,0,0,.12)';
        for (let y = b.y + b.h; y > b.y + b.h * (1 - p); y -= 8) c.fillRect(b.x, y, b.w, 1.5);
        if (p >= 1) { c.fillStyle = '#fef08a'; c.fillRect(b.x + b.w * 0.2, b.y + b.h * 0.3, 6, 8); c.fillRect(b.x + b.w * 0.6, b.y + b.h * 0.3, 6, 8); }
      }
      if (kr.has(k.kode)) { c.strokeStyle = '#ef4444'; c.lineWidth = 2.5; c.strokeRect(b.x, b.y, b.w, b.h); }
      c.fillStyle = '#0f172a'; c.font = 'bold 15px system-ui'; c.textAlign = 'center';
      c.fillText(k.kode, b.x + b.w / 2, b.y + b.h / 2 + 5); c.textAlign = 'left';
      if (!S.an) { c.font = '10px system-ui'; c.fillText(f1(plan.durasi[k.kode]) + 'h', b.x + 3, b.y + b.h - 3); }
    });

    // derek
    const aktif = S.an ? K.filter((k) => { const p = prog(k.kode); return p > 0 && p < 1; }) : [];
    const ak = aktif[aktif.length - 1], tg = ak && BL[ak.kode];
    const tx = tg ? tg.x + tg.w / 2 : 690, ty = tg ? tg.y + tg.h * (1 - prog(ak.kode)) - 26 : 150;
    S.cx += (tx - S.cx) * Math.min(1, dt * 2);
    S.cy += (ty - S.cy) * Math.min(1, dt * 2);
    c.fillStyle = '#f59e0b'; c.fillRect(776, 56, 10, GY - 56); c.fillRect(556, 50, 270, 8);
    c.fillStyle = '#475569'; c.fillRect(800, 58, 28, 18); c.fillRect(764, 44, 24, 14);
    c.strokeStyle = '#b45309'; c.lineWidth = 1; c.beginPath();
    for (let y = 70; y < GY; y += 22) { c.moveTo(776, y); c.lineTo(786, y + 22); }
    c.stroke();
    c.fillStyle = '#111'; c.fillRect(S.cx - 6, 58, 12, 7);
    const sw = Math.sin(t * 3) * 4;
    c.strokeStyle = '#111'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(S.cx, 65); c.lineTo(S.cx + sw, S.cy); c.stroke();
    if (tg) { c.font = '20px serif'; c.fillText('🧱', S.cx - 10 + sw, S.cy + 18); }

    // pekerja
    c.font = '24px serif';
    if (S.an) {
      aktif.forEach((k) => {
        const b = BL[k.kode], p = prog(k.kode), sakit = efek('sakit'), sk = sakit && sakit.kode === k.kode, bo = bonus() && bonus().kode === k.kode;
        for (let j = 0; j < 2; j++) {
          const wx = b.x + b.w * (0.25 + 0.4 * j) - 10, wy = b.y + b.h * (1 - p) - 2 + Math.sin(t * (bo ? 18 : 9) + j * 2) * 2;
          c.font = '24px serif'; c.fillText('👷', wx, wy);
          if (sk) c.fillText('🤒', wx + 2, wy - 28);
          else { c.save(); c.translate(wx + 22, wy - 10); c.rotate(Math.sin(t * (bo ? 20 : 10) + j) * 0.9); c.font = '16px serif'; c.fillText('🔨', -4, 0); c.restore(); }
        }
      });
    } else {
      c.fillText('👷', 90 + Math.sin(t * 2) * 6, GY + 2); c.fillText('📋', 130, GY + 2); c.fillText('👷', 155 + Math.sin(t * 2 + 1) * 6, GY + 2);
    }
    if (S.m === 'end') {
      c.font = '24px serif';
      for (let i = 0; i < 5; i++) c.fillText(S.late ? '😰' : '🙌', 230 + i * 80, GY + 2 - Math.abs(Math.sin(S.endT * 6 + i)) * (S.late ? 3 : 22));
    }

    // efek kejadian
    if (hujan) {
      if (S.drops.length < 170) for (let i = 0; i < 9; i++) S.drops.push({ x: Math.random() * CW, y: -Math.random() * CH, v: 500 + Math.random() * 200 });
      c.strokeStyle = 'rgba(186,230,253,.85)'; c.lineWidth = 1.2; c.beginPath();
      S.drops.forEach((o) => { o.y += o.v * dt; o.x -= 60 * dt; if (o.y > GY + 30) { o.y = -10; o.x = Math.random() * (CW + 80); } c.moveTo(o.x, o.y); c.lineTo(o.x + 3, o.y - 12); });
      c.stroke();
      if (Math.random() < 0.008) S.flash = 0.5;
    } else S.drops.length = 0;
    const rusak = efek('rusak'), bz = bonus();
    for (const e of [rusak, bz]) {
      if (e && Math.random() < 0.35) { const b = BL[e.kode]; S.px.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vx: (Math.random() - 0.5) * 30, vy: -45, life: 1, e: e === rusak ? '💨' : '✨', g: 0 }); }
    }
    if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash})`; c.fillRect(0, 0, CW, CH); S.flash -= dt * 1.5; }
    S.px = S.px.filter((q) => (q.life -= dt) > 0);
    S.px.forEach((q) => {
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; c.globalAlpha = Math.min(1, q.life);
      if (q.e) { c.font = '18px serif'; c.fillText(q.e, q.x, q.y); } else { c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.3); c.fill(); }
    });
    c.globalAlpha = 1;
    if (S.an && S.day > L.deadline) { c.fillStyle = `rgba(220,38,38,${0.12 + 0.1 * Math.sin(t * 10)})`; c.fillRect(0, 0, CW, CH); }

    // HUD
    c.fillStyle = 'rgba(15,23,42,.78)'; c.fillRect(12, 12, 250, 54);
    c.fillStyle = '#fff'; c.font = 'bold 14px system-ui'; c.fillText(`Hari ${Math.floor(S.day)} / deadline ${L.deadline}`, 22, 32);
    const r = Math.min(1.2, S.day / L.deadline);
    c.fillStyle = '#334155'; c.fillRect(22, 42, 200, 10);
    c.fillStyle = r < 0.8 ? '#4ade80' : r <= 1 ? '#fbbf24' : '#ef4444'; c.fillRect(22, 42, 200 * Math.min(1, r), 10);
    c.font = '16px serif'; c.fillText('🏁', 228, 54);
    if (S.m === 'end') {
      const s = 1 + Math.min(0.3, S.endT) * 0.5 + Math.sin(S.endT * 6) * 0.03;
      c.save(); c.translate(CW / 2, 170); c.scale(s, s); c.textAlign = 'center'; c.font = 'bold 40px system-ui'; c.lineWidth = 6; c.strokeStyle = '#fff';
      c.fillStyle = S.late ? '#ef4444' : '#16a34a';
      const m = S.late ? '🚨 TERLAMBAT!' : '🎉 SELESAI TEPAT WAKTU!';
      c.strokeText(m, 0, 0); c.fillText(m, 0, 0); c.restore();
    }
  }

  // ---------- menjalankan proyek ----------
  async function jalankan() {
    if (busy || !plan) return;
    busy = true;
    beep(500, 0.2);
    ['btnJalan', 'btnReset', 'btnKonsultan'].forEach((id) => { $(id).disabled = true; });
    try {
      const r = await api('/simulation/run', { playerId: DATA.playerId, level: L.id, mode: MODE, crash, hint });
      maxDay = Math.max(maxDay, r.T + 3);
      $('gantt').innerHTML = barisGantt(r, r.durasi, true);
      $('cur').style.display = 'block';
      $('btnLewati').hidden = false;
      S = baru();
      S.m = 'run';
      S.an = r;
      S.d = r.durasi;
      S.kr = new Set(r.kritis);
      S.ev = r.kejadian.map((e) => ({ ...e, s: false }));
      S.late = r.telat > 1e-9;
      S.logId = r.logId;
      cv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {
      toast('❌ ' + e.message);
      busy = false;
      ['btnJalan', 'btnReset', 'btnKonsultan'].forEach((id) => { $(id).disabled = false; });
    }
  }

  // ---------- tombol ----------
  $('gantt').addEventListener('click', (e) => {
    const b = e.target.closest('[data-adj]');
    if (b) ubah(b.dataset.adj, Number(b.dataset.v));
  });
  $('btnJalan').onclick = jalankan;
  $('btnReset').onclick = () => {
    if (busy) return;
    K.forEach((k) => { crash[k.kode] = 0; });
    refresh();
  };
  $('btnKonsultan').onclick = async () => {
    if (busy) return;
    try {
      const r = await api('/simulation/suggest', { level: L.id, mode: MODE });
      hint++;
      crash = r.crash;
      beep(700, 0.2, 'triangle');
      refresh();
      toast(`💡 Saran konsultan dipasang (−${DATA.biayaKonsultan} jt skor)`);
    } catch (e) { toast('❌ ' + e.message); }
  };
  $('btnLewati').onclick = () => { S.spd = 22; };
  $('snd').onclick = () => { sound = !sound; $('snd').textContent = sound ? '🔊' : '🔇'; };

  susunBlok();
  refresh();
  requestAnimationFrame(frame);
})();
