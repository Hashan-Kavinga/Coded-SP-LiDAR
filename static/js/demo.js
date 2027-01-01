// Interactive results explorer. All data are precomputed files under static/data (see static/data/README.txt).
(function () {
  const ROOT = './static/data/';
  const DS_LABEL = { hypersim: 'Hypersim', nyu: 'NYUv2', diode: 'DIODE' };
  const CONDS = [['easy', 'Easy', 10, 3], ['medium', 'Medium', 2, 0.5], ['hard', 'Hard', 1, 0.01]];
  const METHODS = {
    gt:         { label: 'Ground truth', short: 'GT' },
    no_photon:  { label: 'Ours (index only)', short: 'Ours', ours: true },
    ours:       { label: 'Ours + count', short: 'Ours + count', ours: true },
    tpami:      { label: 'Deep Boosting (full histogram)', short: 'Deep Boosting' },
    csph_tpami: { label: 'Learned CSPH + Deep Boosting', short: 'Learned CSPH + DB' },
    ddfn:       { label: 'Learned CSPH + DDFN (depth only)', short: 'Learned CSPH + DDFN', depthOnly: true },
    ssp:        { label: 'Deka et al.† (depth only)', short: 'Deka et al.', depthOnly: true },
    ssdr:       { label: 'SSDR (depth only)', short: 'SSDR', depthOnly: true },
    mf:         { label: 'Matched filter (per pixel, full histogram)', short: 'Matched filter', depthOnly: true },
  };
  const ORDER = ['no_photon', 'ours', 'tpami', 'csph_tpami', 'ddfn', 'ssp', 'ssdr', 'mf'];
  const S = { index: null, scene: null, cond: 'hard', view: 'depth', A: 'tpami', B: 'no_photon', split: 0.5, probe: null, ds: 'all' };
  const numCache = {}, binCache = {};
  const $ = id => document.getElementById(id);

  function payload(m, ce) {
    if (m === 'no_photon') return '3.5 bits/pixel (14-bit index per 2×2 block)';
    if (m === 'ours') { const bn = Math.ceil(Math.log2(ce.max_count + 1)); return `3.5 + ${bn} = ${(3.5 + bn).toFixed(1)} bits/pixel (index + fixed-length count, n<sub>max</sub> = ${ce.max_count} in this frame)`; }
    if (m === 'ssdr') return 'full 1024-bin histogram (nominal 8,192 bits/pixel), pixel-wise ML depth refined with a point-cloud score prior';
    if (m === 'tpami' || m === 'mf') return 'full 1024-bin histogram (nominal 8,192 bits/pixel at 8 bits/bin)';
    if (m === 'csph_tpami' || m === 'ddfn') return 'learned CSPH coefficients, same 2×2 spatial and blockwise temporal coding (FP32 coefficients)';
    if (m === 'ssp') return 'full histogram + clean grayscale guide image';
    return '';
  }
  function avail(m) { return m === 'gt' || (S.scene && S.scene.conds[S.cond].methods[m]); }
  function sdir() { return ROOT + 'scenes/' + S.scene.id + '/'; }
  function imgUrl(m, kind) {
    if (m === 'gt') return sdir() + (kind === 'depth' ? 'gt_depth.jpg' : 'gt_refl.jpg');
    return sdir() + S.cond + '/' + m + '_' + kind + '.jpg';
  }
  function numUrl(m) { return m === 'gt' ? sdir() + 'gt_depth_num.png' : sdir() + S.cond + '/' + m + '_depth_num.png'; }

  function loadNum(url) {   // 256x192 PNG, depth in mm = R*256 + G
    if (numCache[url]) return numCache[url];
    numCache[url] = new Promise((res, rej) => {
      const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
        x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data; const out = new Float32Array(im.width * im.height);
        for (let i = 0; i < out.length; i++) out[i] = (d[4 * i] * 256 + d[4 * i + 1]) / 1000;
        res({ w: im.width, h: im.height, v: out });
      }; im.onerror = rej; im.src = url;
    });
    return numCache[url];
  }
  function loadBins(url) {
    if (binCache[url]) return binCache[url];
    binCache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(buf => {
      const a = new Uint16Array(buf); const off = []; let i = 0;
      while (i < a.length) { off.push(i); i += 1 + a[i]; }
      return { a, off };
    });
    return binCache[url];
  }

  // ---------- gallery ----------
  function buildGallery() {
    const g = $('gallery'); g.innerHTML = '';
    for (const sc of S.index) {
      if (S.ds !== 'all' && sc.dataset !== S.ds) continue;
      const d = document.createElement('div'); d.className = 'thumb' + (S.scene && S.scene.id === sc.id ? ' on' : '');
      d.innerHTML = `<img loading="lazy" src="${ROOT}scenes/${sc.id}/thumb.jpg" alt=""><span>${DS_LABEL[sc.dataset]} · ${sc.name.replace(/^\d+_/, '')}</span>`;
      d.onclick = () => { S.scene = sc; S.probe = null; buildGallery(); refresh(); };
      g.appendChild(d);
    }
  }
  function buildControls() {
    const cs = $('condSeg');
    cs.innerHTML = CONDS.map(([k, l, p, s]) => `<button data-c="${k}" class="${k === S.cond ? 'on' : ''}">${l} <span style="opacity:.7">(${p} PPP, SBR ${s})</span></button>`).join('');
    cs.querySelectorAll('button').forEach(b => b.onclick = () => { S.cond = b.dataset.c; cs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); refresh(); });
    $('viewSeg').querySelectorAll('button').forEach(b => b.onclick = () => { S.view = b.dataset.v; $('viewSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); refresh(); });
    $('dsTabs').querySelectorAll('button').forEach(b => b.onclick = () => { S.ds = b.dataset.ds; $('dsTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); buildGallery(); });
    $('selA').onchange = e => { S.A = e.target.value; refresh(); };
    $('selB').onchange = e => { S.B = e.target.value; refresh(); };
  }
  function fillSelects() {
    for (const [id, key] of [['selA', 'A'], ['selB', 'B']]) {
      const sel = $(id); const opts = ['gt', ...ORDER].filter(avail);
      if (!opts.includes(S[key])) S[key] = key === 'B' ? 'no_photon' : 'gt';
      sel.innerHTML = opts.map(m => `<option value="${m}" ${m === S[key] ? 'selected' : ''}>${METHODS[m].label}</option>`).join('');
    }
  }

  // ---------- main comparison ----------
  async function paintSide(m, img, can) {
    const ctx = can.getContext('2d');
    if (S.view === 'error' || (S.view === 'refl' && (METHODS[m].depthOnly))) {
      img.style.display = 'none'; can.style.display = 'block'; can.width = 256; can.height = 192;
      if (S.view === 'refl') { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, 256, 192); ctx.fillStyle = '#ccc'; ctx.font = '13px LMRoman, serif'; ctx.textAlign = 'center'; ctx.fillText('depth-only method: no reflectivity', 128, 96); return; }
      const [p, g, mk] = await Promise.all([loadNum(numUrl(m)), loadNum(numUrl('gt')), loadMask()]);
      const id = ctx.createImageData(256, 192);
      for (let i = 0; i < p.v.length; i++) {
        let c = [0, 0, 0]; if (mk[i]) c = cmapColor('magma', Math.abs(p.v[i] - g.v[i]) / 0.30);
        id.data[4 * i] = c[0]; id.data[4 * i + 1] = c[1]; id.data[4 * i + 2] = c[2]; id.data[4 * i + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);
    } else { can.style.display = 'none'; img.style.display = 'block'; img.src = imgUrl(m, S.view); }
  }
  let maskP = {};
  function loadMask() {
    const url = sdir() + 'mask.png'; if (maskP[url]) return maskP[url];
    maskP[url] = new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, 256, 192).data; const m = new Uint8Array(256 * 192); for (let i = 0; i < m.length; i++) m[i] = d[4 * i] > 127; res(m); }; im.src = url; });
    return maskP[url];
  }
  function setSplit(f) { S.split = Math.max(0, Math.min(1, f)); $('clipB').style.clipPath = `inset(0 0 0 ${S.split * 100}%)`; $('bar').style.left = (S.split * 100) + '%'; }

  function drawBar() {
    if (S.view === 'depth') depthBar($('cbar'));
    else if (S.view === 'error') drawColorbar($('cbar'), 'magma', 0, 0.30, [0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30], 'cm', t => Math.round(t * 100));
    else drawColorbar($('cbar'), 'gray', 0, 1, [0, 0.2, 0.4, 0.6, 0.8, 1], 'refl.', t => t.toFixed(1));
  }

  // ---------- context + strip + metrics ----------
  function context() {
    $('ctxRgb').src = sdir() + 'rgb.jpg'; $('ctxGt').src = sdir() + 'gt_depth.jpg'; $('ctxGtR').src = sdir() + 'gt_refl.jpg';
    $('ctxCnt').src = sdir() + S.cond + '/counts.jpg'; $('ctxMf').src = sdir() + S.cond + '/mf_depth.jpg'; $('ctxOurs').src = imgUrl('no_photon', 'depth');
    depthBar($('cbar2'));
  }
  function strip() {
    const ce = S.scene.conds[S.cond]; const el = $('strip'); el.innerHTML = '';
    for (const m of ['gt', ...ORDER]) {
      if (!avail(m)) continue;
      const r = m === 'gt' ? null : ce.methods[m];
      const d = document.createElement('div'); d.className = 'cell' + (m === S.A ? ' a' : '') + (m === S.B ? ' b' : '');
      d.innerHTML = `<img src="${imgUrl(m, 'depth')}" alt=""><div>${METHODS[m].short}${r ? `<br>RMSE ${(r.rmse * 100).toFixed(1)} cm` : '<br>&nbsp;'}</div>`;
      d.onclick = e => { if (e.shiftKey) S.A = m; else S.B = m; refresh(); };
      el.appendChild(d);
    }
  }
  function metrics() {
    const ce = S.scene.conds[S.cond]; const rows = ORDER.filter(m => ce.methods[m]);
    const best = k => { const v = rows.filter(m => m !== 'mf').map(m => ce.methods[m][k]).filter(x => x != null); return k === 'd1' || k === 'psnr' ? Math.max(...v) : Math.min(...v); };
    const B = { absrel: best('absrel'), d1: best('d1'), rmse: best('rmse'), mae: best('mae'), psnr: best('psnr') };
    const f = (m, k, dig) => { const v = ce.methods[m][k]; if (v == null) return '&ndash;'; const s = v.toFixed(dig); return m !== 'mf' && Math.abs(v - B[k]) < 1e-9 ? `<b>${s}</b>` : s; };
    let h = '<tr><th class="l">Method</th><th>AbsRel&darr;</th><th>δ<sub>1</sub>&uarr; (%)</th><th>RMSE&darr; (m)</th><th>MAE&darr; (m)</th><th>PSNR&uarr; (dB)</th><th class="l">Payload</th></tr>';
    for (const m of rows) h += `<tr class="${METHODS[m].ours ? 'ours' : ''} ${m === S.A || m === S.B ? 'sel' : ''}"><td class="l">${METHODS[m].label}</td><td>${f(m, 'absrel', 3)}</td><td>${f(m, 'd1', 1)}</td><td>${f(m, 'rmse', 3)}</td><td>${f(m, 'mae', 3)}</td><td>${f(m, 'psnr', 1)}</td><td class="l note">${payload(m, ce)}</td></tr>`;
    $('metricTable').innerHTML = h;
    $('metricNote').textContent = `${DS_LABEL[S.scene.dataset]} ${S.scene.name}, ${S.cond}`;
  }

  // ---------- probe ----------
  async function probe(fx, fy) {
    const ce = S.scene.conds[S.cond]; const G = ce.grid;
    const px = fx * 512, py = fy * 384;
    const gx = Math.max(0, Math.min(G.nx - 1, Math.round((px - G.x0) / G.stride))), gy = Math.max(0, Math.min(G.ny - 1, Math.round((py - G.y0) / G.stride)));
    const X = G.x0 + gx * G.stride, Y = G.y0 + gy * G.stride; S.probe = [fx, fy];
    const mk = $('marker'); mk.style.display = 'block'; mk.style.left = (X / 512 * 100) + '%'; mk.style.top = (Y / 384 * 100) + '%';
    const hi = (Y >> 1) * 256 + (X >> 1);
    const A = S.A, B = S.B;                                 // fixed for this probe (the selects may change while data load)
    const list = [...new Set(['gt', A, B, 'no_photon', 'mf'])].filter(avail);
    const vals = await Promise.all(list.map(m => loadNum(numUrl(m))));
    const masks = await loadMask(); const valid = masks[hi];
    const gtv = vals[0].v[hi];
    let h = `<b class="cm">Pixel (${X}, ${Y})</b> <span class="note">of 512&times;384; probe snaps to the ${G.stride}-px grid where photon data are stored</span><table style="margin-top:4px">`;
    list.forEach((m, i) => { const v = vals[i].v[hi]; h += `<tr><td>${METHODS[m].label}</td><td><b>${m === 'gt' && !valid ? 'invalid' : v.toFixed(3) + ' m'}</b></td><td class="note">${m !== 'gt' && valid ? '|err| ' + (Math.abs(v - gtv) * 100).toFixed(1) + ' cm' : ''}</td></tr>`; });
    h += '</table>'; $('readout').innerHTML = h;
    const bins = await loadBins(sdir() + S.cond + '/photons.bin');
    const k = gy * G.nx + gx; const o = bins.off[k]; const n = bins.a[o]; const ts = bins.a.subarray(o + 1, o + 1 + n);
    const marks = [['GT', valid ? gtv : null, '#000', [5, 4]], ['Ours', vals[list.indexOf('no_photon')].v[hi], '#B9770E', []]];
    if (B !== 'no_photon' && B !== 'gt') marks.push([METHODS[B].short, vals[list.indexOf(B)].v[hi], '#3273dc', []]);
    else if (A !== 'gt' && A !== 'no_photon') marks.push([METHODS[A].short, vals[list.indexOf(A)].v[hi], '#3273dc', []]);
    plotHist($('histCanvas'), ts, ce.K, marks, `${n} photons at this pixel (${S.cond}: ${CONDS.find(c => c[0] === S.cond).slice(2).join(' PPP, SBR ')})`);
    $('histNote').innerHTML = (ce.exact_histogram
      ? '<span class="badge ok">identical histogram</span> This is the exact Poisson draw (SHA-256 verified) that all methods received.'
      : '<span class="badge warn">independent draw</span> Re-simulated with the paper’s simulator, condition and seed on CPU; the restored outputs came from the GPU draw, so photon positions differ while the statistics are the same.')
      + ' Bin width 39.06&nbsp;ps (0.586&nbsp;cm of depth per bin; 1024 bins = 6&nbsp;m).';
    drawPayload(ts, ce.K, valid ? gtv : null);
  }


  // ---------- what each method receives for this pixel (to scale: 1 square = 8 bits) ----------
  const PAY = [
    { g: 'full', bits: 8192, name: 'Full histogram', how: '1,024 time bins &times; 8 bits', ms: ['tpami', 'ssp', 'ssdr', 'mf'] },
    { g: 'csph', bits: 256, name: 'Learned CSPH', how: 'compressed coefficients', ms: ['csph_tpami', 'ddfn'] },
    { g: 'idx', bits: 3.5, name: 'Ours (index only)', how: 'one 14-bit codeword per 2&times;2 block', ms: ['no_photon'] },
    { g: 'cnt', bits: 13.5, name: 'Ours + count', how: 'codeword + 10-bit photon count', ms: ['ours'] },
  ];
  function drawPayload(ts, K, gtDepth) {
    const host = $('payload'); if (!host) return;
    const short = ms => ms.map(m => METHODS[m].short).join(' &middot; ');
    host.innerHTML = `<div class="pay-h"><b>What the receiver gets for this pixel</b><span>to scale: 1 square = 8 bits</span></div>` +
      PAY.map(p => {
        const side = p.ms.includes(S.A) ? ' a' : p.ms.includes(S.B) ? ' b' : '';
        const bits = p.bits >= 1000 ? p.bits.toLocaleString('en-US') : p.bits;
        return `<div class="pay-row${side}" data-g="${p.g}"><canvas></canvas><div class="pay-l"><b>${p.name}</b> <span class="pay-b">${bits} bits</span>` +
          `<div>${p.how}</div><div class="pay-m">${short(p.ms)}</div></div></div>`;
      }).join('') +
      `<p class="pay-n">Full-histogram cells show this pixel's photons per time bin (darker = more photons); the outlined bin is the true depth. ` +
      `Our receiver gets ${(8192 / 3.5).toFixed(0)}&times; fewer bits than the full histogram and ${(256 / 3.5).toFixed(0)}&times; fewer than CSPH.</p>`;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#2f2b27', paper = css.getPropertyValue('--off').trim() || '#e4ded4';
    const acc = css.getPropertyValue('--accent').trim() || '#B9770E', blue = css.getPropertyValue('--cmp-a').trim() || '#3d6fa8';
    const COLS = 32, gap = 1;
    const rows = host.querySelectorAll('.pay-row');
    const cs = Math.max(4, Math.min(8, Math.floor((host.clientWidth * 0.55 - (COLS - 1) * gap) / COLS)));   // cell size in CSS px
    const h = new Uint16Array(K); for (const t of ts) if (t < K) h[t]++;
    let mx = 1; for (const v of h) mx = Math.max(mx, v);
    const gtBin = gtDepth == null ? -1 : Math.round(gtDepth * K / 6);
    rows.forEach((row, ri) => {
      const p = PAY[ri], cv = row.querySelector('canvas');
      const cells = p.bits / 8, n = Math.ceil(cells), nr = Math.ceil(n / COLS), nc = Math.min(COLS, n);
      const W = nc * (cs + gap) - gap, H = nr * (cs + gap) - gap, dpr = window.devicePixelRatio || 1;
      cv.style.width = Math.max(W, cs) + 'px'; cv.style.height = H + 'px'; cv.width = Math.ceil(Math.max(W, cs) * dpr); cv.height = Math.ceil(H * dpr);
      const c = cv.getContext('2d'); c.scale(dpr, dpr);
      for (let i = 0; i < n; i++) {
        const x = (i % COLS) * (cs + gap), y = Math.floor(i / COLS) * (cs + gap);
        const frac = Math.min(1, cells - i);                       // last square of a fractional budget is partly filled
        if (p.g === 'full') {
          const v = h[i] / mx; c.fillStyle = v > 0 ? `rgba(47,43,39,${0.25 + 0.75 * v})` : paper; c.fillRect(x, y, cs, cs);
          if (i === gtBin) { c.strokeStyle = acc; c.lineWidth = 2; c.strokeRect(x - 1, y - 1, cs + 2, cs + 2); }
        } else {
          c.fillStyle = paper; c.fillRect(x, y, cs, cs);
          c.fillStyle = p.g === 'csph' ? blue : acc; c.fillRect(x, y, cs * frac, cs);
        }
      }
    });
  }

  // Histogram plot (shared with the simulator). ts: Uint16 bin indices of photons.
  window.plotHist = function (canvas, ts, K, marks, title) {
    const dpr = window.devicePixelRatio || 1; const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; const c = canvas.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const RB = 4; const nb = Math.ceil(K / RB); const h = new Uint16Array(nb); for (const t of ts) h[Math.min(nb - 1, (t / RB) | 0)]++;
    let mx = 1; for (const v of h) mx = Math.max(mx, v);
    const L = 44, R = 10, T = 22, B = 34; const pw = W - L - R, ph = H - T - B;
    c.font = '12px LMRoman, serif'; c.fillStyle = '#222'; c.strokeStyle = '#222';
    c.fillStyle = '#7a7a7a'; for (let i = 0; i < nb; i++) if (h[i]) { const bh = h[i] / mx * ph; c.fillRect(L + i / nb * pw, T + ph - bh, Math.max(1, pw / nb), bh); }
    c.fillStyle = '#222'; c.beginPath(); c.moveTo(L, T); c.lineTo(L, T + ph); c.lineTo(L + pw, T + ph); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let d = 0; d <= 6; d++) { const x = L + d / 6 * pw; c.beginPath(); c.moveTo(x, T + ph); c.lineTo(x, T + ph + 4); c.stroke(); c.fillText(d, x, T + ph + 6); }
    c.fillText('depth (m)   [time bin = depth × 1024 / 6]', L + pw / 2, T + ph + 19);
    c.textAlign = 'right'; c.textBaseline = 'middle'; const step = Math.max(1, Math.ceil(mx / 4));
    for (let v = 0; v <= mx; v += step) { const y = T + ph - v / mx * ph; c.fillText(v, L - 6, y); c.beginPath(); c.moveTo(L - 3, y); c.lineTo(L, y); c.stroke(); }
    c.save(); c.translate(11, T + ph / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText(`counts / ${RB} bins`, 0, 0); c.restore();
    let ly = T + 4;
    for (const [name, d, col, dash] of marks) {
      if (d == null) continue; const x = L + d / 6 * pw; c.strokeStyle = col; c.setLineDash(dash); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, T); c.lineTo(x, T + ph); c.stroke(); c.setLineDash([]); c.lineWidth = 1;
      c.fillStyle = col; c.textAlign = 'right'; c.fillText(`${name}: ${d.toFixed(3)} m`, L + pw - 4, ly + 6); ly += 15;
    }
    c.fillStyle = '#222'; c.textAlign = 'left'; c.textBaseline = 'top'; c.font = 'italic 12px LMRoman, serif'; c.fillText(title, L + 4, 4);
  };

  async function refresh() {
    if (!S.scene) return;
    fillSelects(); buildControlsState();
    const ce = S.scene.conds[S.cond];
    $('tagA').textContent = METHODS[S.A].short; $('tagB').textContent = METHODS[S.B].short;
    $('payloadNote').innerHTML = `<b>${METHODS[S.B].short}</b>: ${payload(S.B, ce) || 'reference'}`;
    await Promise.all([paintSide(S.A, $('imgA'), $('canA')), paintSide(S.B, $('imgB'), $('canB'))]);
    drawBar(); context(); strip(); metrics();
    if (S.probe) probe(...S.probe); else { $('marker').style.display = 'none'; }
  }
  function buildControlsState() { }

  function initSlider() {
    const cmp = $('cmp'); let drag = false; let moved = false; let down = null;
    const frac = e => { const r = cmp.getBoundingClientRect(); const p = e.touches ? e.touches[0] : e; return [(p.clientX - r.left) / r.width, (p.clientY - r.top) / r.height]; };
    $('bar').addEventListener('pointerdown', e => { drag = true; e.preventDefault(); e.stopPropagation(); });
    cmp.addEventListener('pointerdown', e => { down = frac(e); moved = false; });
    window.addEventListener('pointermove', e => { if (drag) { setSplit(frac(e)[0]); moved = true; } });
    window.addEventListener('pointerup', e => { if (drag) { drag = false; return; } if (down && !moved && S.scene) { const f = frac(e); if (f[0] >= 0 && f[0] <= 1 && f[1] >= 0 && f[1] <= 1) probe(f[0], f[1]); } down = null; });
    setSplit(0.5);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!$('cmp')) return;                                  // explorer section removed; plotHist stays for the simulator
    buildControls(); initSlider();
    try {
      S.index = window.BITSP_INDEX || await (await fetch(ROOT + 'index.json')).json();
    } catch (e) {
      $('gallery').innerHTML = '<p class="note">Could not load static/data/index.json. If you opened the file directly, serve the folder over HTTP (e.g. <code>python -m http.server</code>).</p>'; return;
    }
    S.scene = S.index.find(s => s.dataset === 'hypersim') || S.index[0];
    buildGallery(); await refresh();
    window.BITSP_INDEX = S.index;
    const ce = S.scene.conds[S.cond]; probe((ce.grid.x0 + ce.grid.stride * Math.floor(ce.grid.nx / 2)) / 512, (ce.grid.y0 + ce.grid.stride * Math.floor(ce.grid.ny / 2)) / 384);
  });
})();
