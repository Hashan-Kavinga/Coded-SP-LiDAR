// In-browser SPAD measurement simulator (observation model of the paper; no learned restoration).
(function () {
  const W = 256, H = 192, K = 1024, DMAX = 6.0;
  const $ = id => document.getElementById(id);
  const U = { depth: null, refl: null, reflImg: null, polarity: 'far', reflMode: 'const', ppp: 1, sbr: 0.01, pulse: null, res: null, fromDataset: false };

  // ---------- random ----------
  function gauss() { let u = 0, v = 0; while (u === 0) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function poisson(l) {
    if (l <= 0) return 0;
    if (l < 30) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    return Math.max(0, Math.round(l + Math.sqrt(l) * gauss()));
  }

  // ---------- image helpers ----------
  function imageToGray(img) {   // centre-crop to 4:3 and resize to W x H, return Float32 gray in [0,1]
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const ar = img.width / img.height, t = W / H; let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (ar > t) { sw = img.height * t; sx = (img.width - sw) / 2; } else { sh = img.width / t; sy = (img.height - sh) / 2; }
    x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; const g = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
    return g;
  }
  function pct(a, p) { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]; }
  function grayToDepth(g) {     // affine map of the [0.5, 99.5] percentile range into 1-5 m (as in the paper's preprocessing)
    const lo = pct(g, 0.5), hi = pct(g, 99.5); const d = new Float32Array(g.length);
    for (let i = 0; i < g.length; i++) { let t = hi > lo ? (g[i] - lo) / (hi - lo) : 0.5; t = Math.max(0, Math.min(1, t)); if (U.polarity === 'near') t = 1 - t; d[i] = 1 + 4 * t; }
    return d;
  }
  function paint(canvas, vals, cmap, lo, hi) {
    const x = canvas.getContext('2d'); const id = x.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const v = vals[i]; let c = [0, 0, 0]; if (Number.isFinite(v)) c = cmapColor(cmap, (v - lo) / (hi - lo)); id.data.set([c[0], c[1], c[2], 255], 4 * i); }
    x.putImageData(id, 0, 0);
  }

  // ---------- simulation ----------
  function simulate() {
    const P = U.pulse; if (!P || !U.depth) return;
    const t0 = performance.now(); const N = W * H; const d = U.depth;
    const r = U.reflMode === 'img' && U.refl ? U.refl : (U.fromDataset && U.refl ? U.refl : new Float32Array(N).fill(0.5));
    let ms = 0, mr = 0; for (let i = 0; i < N; i++) { ms += r[i] / (d[i] * d[i]); mr += r[i]; } ms /= N; mr /= N;
    const lamDark = 0.00039 * U.ppp;
    const off = new Int32Array(N + 1); const chunks = []; let total = 0;
    const counts = new Float32Array(N); const mf = new Float32Array(N);
    const score = new Float32Array(K);
    for (let i = 0; i < N; i++) {
      const ls = U.ppp * (r[i] / (d[i] * d[i])) / ms, lb = (U.ppp / U.sbr) * (mr > 0 ? r[i] / mr : 1);
      const ns = poisson(ls), nb = poisson(lb), nd = poisson(lamDark); const n = ns + nb + nd;
      const ts = new Uint16Array(n); const tof = Math.round(d[i] / DMAX * K); let k = 0;
      for (let s = 0; s < ns; s++) { const u = Math.random(); let lo = 0, hi = P.cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P.cdf[m] < u) lo = m + 1; else hi = m; } const b = tof + lo + P.first; if (b >= 0 && b < K) ts[k++] = b; }
      for (let s = 0; s < nb + nd; s++) ts[k++] = (Math.random() * K) | 0;
      const tt = ts.subarray(0, k); chunks.push(tt); off[i + 1] = off[i] + k; total += k; counts[i] = k;
      // log-matched filter restricted to the pulse support (weights relative to the floor)
      if (k === 0) { mf[i] = NaN; continue; }
      score.fill(0);
      for (const b of tt) for (let q = 0; q < P.sj.length; q++) { const t = b - (P.sj[q] + P.first); if (t >= 0 && t < K) score[t] += P.sw[q]; }
      let best = 0, bi = 0; for (let t = 0; t < K; t++) if (score[t] > best) { best = score[t]; bi = t; }
      mf[i] = bi * DMAX / K;
    }
    const flat = new Uint16Array(total); let p = 0; for (const c of chunks) { flat.set(c, p); p += c.length; }
    U.res = { off, flat, counts, mf };
    // display
    paint($('upGt'), d, 'viridis', 1, 5); paint($('upMf'), mf, 'viridis', 1, 5);
    const cmax = Math.max(1, pct(counts, 99.5)); paint($('upCnt'), counts, 'gray', 0, cmax);
    const err = new Float32Array(N); let se = 0, nv = 0; for (let i = 0; i < N; i++) { err[i] = Number.isFinite(mf[i]) ? Math.abs(mf[i] - d[i]) : NaN; if (Number.isFinite(err[i])) { se += err[i] * err[i]; nv++; } }
    paint($('upErr'), err, 'magma', 0, 0.30);
    const rmse = Math.sqrt(se / Math.max(1, nv));
    $('upStat').innerHTML = `${(total / N).toFixed(1)} photons/pixel on average; matched-filter RMSE ${(rmse * 100).toFixed(1)} cm (${(performance.now() - t0).toFixed(0)} ms)`;
    showHist(Math.floor(W / 2), Math.floor(H / 2));
  }
  function showHist(x, y) {
    if (!U.res) return; const i = y * W + x; const ts = U.res.flat.subarray(U.res.off[i], U.res.off[i + 1]);
    window.plotHist($('upHist'), ts, K, [['input depth', U.depth[i], '#000', [5, 4]], ['matched filter', Number.isFinite(U.res.mf[i]) ? U.res.mf[i] : null, '#3273dc', []]],
      `simulated pixel (${x}, ${y}) of ${W}×${H}: ${ts.length} photons, ${U.ppp.toFixed(2)} PPP, SBR ${U.sbr.toPrecision(2)}`);
    $('upHistNote').textContent = 'Click a pixel in any of the four maps to see its simulated histogram. Grey bars: photon counts (4 bins per bar).';
  }

  // ---------- UI ----------
  function setPPP(v) { U.ppp = v; $('upPPP').value = Math.log10(v); $('upPPPv').textContent = +v.toPrecision(3); }
  function setSBR(v) { U.sbr = v; $('upSBR').value = Math.log10(v); $('upSBRv').textContent = +v.toPrecision(3); }
  function loadFile(file, cb) { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { cb(im); URL.revokeObjectURL(url); }; im.src = url; }
  function seg(id, fn) { const el = $(id); el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); fn(b); })); }

  document.addEventListener('DOMContentLoaded', async () => {
    drawColorbar($('upCbar'), 'viridis', 1, 5, [1, 2, 3, 4, 5], 'm'); drawColorbar($('upCbarE'), 'magma', 0, 0.30, [0, 0.1, 0.2, 0.3], 'cm', t => Math.round(t * 100));
    try {
      const pj = await (await fetch('./static/data/pulse.json')).json(); const m = pj.bin_mass; const s = m.reduce((a, b) => a + b, 0);
      const cdf = new Float64Array(m.length); let acc = 0; m.forEach((v, j) => { acc += v / s; cdf[j] = acc; });
      const mx = Math.max(...m) / s, eps = 1e-3 * mx; const sj = [], sw = [];
      m.forEach((v, j) => { const w = Math.log(v / s + eps) - Math.log(eps); if (w > 0.05) { sj.push(j); sw.push(w); } });
      U.pulse = { cdf, first: Math.round(pj.first_bin_center_bins), sj: Int16Array.from(sj), sw: Float32Array.from(sw) };
    } catch (e) { $('upStat').textContent = 'Could not load pulse.json (serve the folder over HTTP).'; }
    const drop = $('drop'), file = $('upFile');
    drop.onclick = () => file.click();
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('hover'); }; drop.ondragleave = () => drop.classList.remove('hover');
    const takeDepth = f => loadFile(f, im => { U.fromDataset = false; if (U.reflMode !== 'img') { U.refl = null; $('upRefl').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.r === 'const')); } U.gray = imageToGray(im); U.depth = grayToDepth(U.gray); drop.textContent = 'Loaded: ' + f.name + ' (click to replace)'; simulate(); });
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('hover'); if (e.dataTransfer.files[0]) takeDepth(e.dataTransfer.files[0]); };
    file.onchange = () => file.files[0] && takeDepth(file.files[0]);
    $('upReflFile').onchange = () => { const f = $('upReflFile').files[0]; if (f) loadFile(f, im => { U.refl = imageToGray(im); U.reflMode = 'img'; simulate(); }); };
    seg('upPolarity', b => { U.polarity = b.dataset.p; if (U.gray && !U.fromDataset) { U.depth = grayToDepth(U.gray); simulate(); } });
    seg('upRefl', b => { U.reflMode = b.dataset.r; if (U.reflMode === 'img' && !U.fromDataset) $('upReflFile').click(); else simulate(); });
    seg('upPreset', b => { setPPP(+b.dataset.ppp); setSBR(+b.dataset.sbr); simulate(); });
    $('upPPP').oninput = e => setPPP(Math.pow(10, +e.target.value)); $('upSBR').oninput = e => setSBR(Math.pow(10, +e.target.value));
    $('upRun').onclick = simulate;
    for (const id of ['upGt', 'upMf', 'upCnt', 'upErr']) $(id).addEventListener('click', e => { const r = e.target.getBoundingClientRect(); showHist(Math.min(W - 1, Math.floor((e.clientX - r.left) / r.width * W)), Math.min(H - 1, Math.floor((e.clientY - r.top) / r.height * H))); });
    $('upSample').onclick = async () => {   // GT depth + reflectivity of the first dataset scene (already 1-5 m)
      const idx = window.BITSP_INDEX; if (!idx) return; const sc = idx[0]; const base = './static/data/scenes/' + sc.id + '/';
      const load = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.src = src; });
      const [dn, rf] = await Promise.all([load(base + 'gt_depth_num.png'), load(base + 'gt_refl.jpg')]);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(dn, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data; U.depth = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) { const v = (d[4 * i] * 256 + d[4 * i + 1]) / 1000; U.depth[i] = v > 0.5 ? v : 6.0; }
      U.refl = imageToGray(rf); U.fromDataset = true; $('upRefl').querySelectorAll('button').forEach(x => x.classList.remove('on')); drop.textContent = `Using GT of ${sc.name} (with its reflectivity). Drop a PNG to replace.`; simulate();
    };
    setPPP(1); setSBR(0.01);
  });
})();
