// Results: pick a test frame; one row shows depth (ground truth, inferred) and reflectivity (ground truth, inferred).
// In the inferred tiles, left of the divider = a baseline, right = ours. Both share one divider: it follows the mouse, is dragged on touch, and arrow keys move it.
// A method that does not estimate reflectivity shows a message in place of the image.
(function () {
  const ROOT = './static/data/';
  const DS = { hypersim: 'Hypersim', nyu: 'NYUv2', diode: 'DIODE' };
  const M = {
    gt:         { name: 'Ground truth', bpp: null, refl: true },
    tpami:      { name: 'Deep Boosting', bpp: 8192, refl: true },
    csph_tpami: { name: 'Learned CSPH + Deep Boosting', bpp: 256, refl: true },
    ddfn:       { name: 'Learned CSPH + DDFN', bpp: 256, refl: false },
    ssp:        { name: 'Deka et al.†', bpp: 8192, refl: false },
    ssdr:       { name: 'SSDR', bpp: 8192, refl: false },
    mf:         { name: 'Matched filter', bpp: 8192, refl: false },
    no_photon:  { name: 'Ours (index only)', bpp: 3.5, refl: true },
    ours:       { name: 'Ours + count', bpp: 13.5, refl: true },
  };
  const S = { index: null, scene: null, cond: 'hard', ds: 'hypersim', base: 'tpami', ours: 'no_photon' };
  const $ = id => document.getElementById(id);
  const fmtB = b => b == null ? '' : (b >= 1000 ? b.toLocaleString('en-US') : String(b)) + ' bpp';
  const grad = name => 'linear-gradient(90deg,' + Array.from({ length: 9 }, (_, i) => { const c = cmapColor(name, i / 8); return `rgb(${c[0]},${c[1]},${c[2]})`; }).join(',') + ')';
  // Generic label: "Hypersim scene 01", numbered within each dataset in gallery order (no sample-specific names).
  const label = sc => { const k = S.index.filter(s => s.dataset === sc.dataset).indexOf(sc) + 1; return `${DS[sc.dataset]} scene ${String(k).padStart(2, '0')}`; };
  const sdir = sc => ROOT + 'scenes/' + sc.id + '/';
  const has = (sc, m) => m === 'gt' || !!sc.conds[S.cond].methods[m];
  const img = (sc, m, prop) => m === 'gt' ? `${sdir(sc)}gt_${prop}.jpg` : `${sdir(sc)}${S.cond}/${m}_${prop}.jpg`;
  const PROPS = { depth: { name: 'Depth', map: 'viridis', lo: '1 m', hi: '5 m' }, refl: { name: 'Reflectivity', map: 'gray', lo: '0', hi: '1' } };
  const plain = m => M[m].name.replace('†', '');

  // ---------- gallery ----------
  function gallery() {
    const g = $('glGallery'); g.innerHTML = '';
    for (const sc of S.index) {
      if (sc.dataset !== S.ds) continue;
      const d = document.createElement('button'); d.type = 'button'; d.className = 'thumb' + (sc === S.scene ? ' on' : '');
      d.innerHTML = `<img loading="lazy" src="${sdir(sc)}thumb.jpg" alt=""><span>${label(sc)}</span>`;
      d.onclick = () => { S.scene = sc; if (!has(sc, S.base)) S.base = 'tpami'; syncControls(); gallery(); build(); };
      g.appendChild(d);
    }
  }

  // ---------- the compare tile ----------
  // names, bits per pixel and scores under the inferred tile: left = baseline, right = ours; the better score is bold
  function scores(sc, prop) {
    const me = sc.conds[S.cond].methods, depth = prop === 'depth';
    const val = r => !r ? null : depth ? (r.rmse != null ? r.rmse * 100 : null) : (r.psnr != null ? r.psnr : null);
    const vb = M[S.base].refl || depth ? val(me[S.base]) : null, vo = val(me[S.ours]), win = vb == null || (depth ? vo <= vb : vo >= vb);
    const cell = (m, v, best, c) => `<div class="${c}"><b>${m === 'no_photon' ? 'Ours' : M[m].name}</b><span>${fmtB(M[m].bpp)}</span><span class="sv${best ? ' best' : ''}">${v == null ? '–' : v.toFixed(1) + (depth ? ' cm' : ' dB')}</span></div>`;
    return cell(S.base, vb, !win, 'sl') + cell(S.ours, vo, win, 'sr');
  }
  let split = 0.5;
  const setSplit = f => {
    split = Math.max(0, Math.min(1, f));
    document.querySelectorAll('#glGrid .inf-vid').forEach(v => {
      v.querySelector('.clip').style.clipPath = `inset(0 0 0 ${split * 100}%)`; v.querySelector('.div').style.left = split * 100 + '%';
      const n = v.querySelector('.norefl'); n.style.width = split * 100 + '%'; n.classList.toggle('tight', split < 0.4);
      v.setAttribute('aria-valuenow', Math.round(split * 100));
    });
  };
  function tile(sc, prop) {
    const P = PROPS[prop], el = document.createElement('figure'); el.className = 'wtile';
    el.innerHTML = `<div class="wt-h">${P.name}<small>inferred</small></div>
      <div class="wt-vid inf-vid" tabindex="0" role="slider" aria-label="${P.name} comparison divider: baseline left, ours right" aria-valuemin="0" aria-valuemax="100">
        <img class="in" alt=""><div class="norefl" hidden><p></p></div><div class="clip"><img class="out" alt=""></div>
        <div class="div"><i>&#8596;</i></div></div>
      <figcaption class="wt-foot"><div class="gcbar"><span>${P.lo}</span><span class="bar" style="background:${grad(P.map)}"></span><span>${P.hi}</span></div><div class="wt-sc"></div></figcaption>`;
    const vid = el.querySelector('.wt-vid'), q = c => el.querySelector(c);
    el.repaint = () => {
      const none = prop === 'refl' && !M[S.base].refl;
      q('.norefl').hidden = !none; q('img.in').hidden = none;
      if (none) { q('img.in').removeAttribute('src'); q('.norefl p').innerHTML = `<b>${plain(S.base)}</b> does not infer reflectivity`; }
      else { q('img.in').src = img(sc, S.base, prop); q('img.in').alt = `${plain(S.base)} ${P.name.toLowerCase()}`; }
      q('img.out').src = img(sc, S.ours, prop); q('img.out').alt = `${M[S.ours].name} ${P.name.toLowerCase()}`;
      q('.wt-sc').innerHTML = scores(sc, prop);
    };
    let drag = false;
    const pos = e => { const r = vid.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
    vid.addEventListener('pointerdown', e => { drag = true; if (e.pointerType !== 'mouse') vid.setPointerCapture(e.pointerId); setSplit(pos(e)); });
    vid.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') setSplit(pos(e)); });
    vid.addEventListener('pointerup', () => { drag = false; });
    vid.addEventListener('pointercancel', () => { drag = false; });
    vid.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { setSplit(split + (e.key === 'ArrowLeft' ? -0.05 : 0.05)); e.preventDefault(); } });
    el.repaint();
    return el;
  }
  function gtTile(sc, prop) {
    const P = PROPS[prop], el = document.createElement('figure'); el.className = 'wtile gt-tile';
    el.innerHTML = `<div class="wt-h">${P.name}<small>ground truth</small></div>
      <div class="wt-vid gt-vid"><img src="${img(sc, 'gt', prop)}" alt="Ground-truth ${P.name.toLowerCase()}"></div>
      <figcaption class="wt-foot"><div class="gcbar"><span>${P.lo}</span><span class="bar" style="background:${grad(P.map)}"></span><span>${P.hi}</span></div></figcaption>`;
    return el;
  }
  function info() { const ce = S.scene.conds[S.cond]; $('glInfo').textContent = `${label(S.scene)}: ${ce.mean_count.toFixed(1)} detected photons per pixel on average (signal + background).`; }
  function build() {
    const g = $('glGrid'); g.innerHTML = '';
    for (const p of ['depth', 'refl']) g.append(gtTile(S.scene, p), tile(S.scene, p));
    setSplit(0.5); info();
  }

  // ---------- controls ----------
  const KEYS = { glCond: 'cond', glBase: 'base', glOurs: 'ours', glDsTabs: 'ds' };
  function syncControls() {
    for (const [id, key] of Object.entries(KEYS)) {
      const el = $(id); if (!el) continue;
      el.querySelectorAll('button').forEach(b => {
        b.classList.toggle('on', b.dataset.v === S[key]);
        if (key === 'base') {
          const m = b.dataset.v, missing = S.scene && !has(S.scene, m);
          b.disabled = missing;
          b.title = missing ? `${M[m].name} was not run on this frame` : M[m].refl ? '' : `${plain(m)} infers depth only`;
        }
      });
    }
  }
  function setKey(key, v) {
    if (S[key] === v) return;
    S[key] = v;
    if (S.scene && !has(S.scene, S.base)) S.base = 'tpami';
    syncControls();
    if (key === 'ds') { S.scene = S.index.find(s => s.dataset === v); if (!has(S.scene, S.base)) S.base = 'tpami'; syncControls(); gallery(); build(); return; }
    document.querySelectorAll('#glGrid .wtile').forEach(t => t.repaint && t.repaint()); info();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!$('glGrid')) return;
    try { S.index = window.BITSP_INDEX || await (await fetch(ROOT + 'index.json')).json(); }
    catch (e) { $('glGrid').innerHTML = '<p class="note">Could not load the scene index (static/data/index.js).</p>'; return; }
    S.scene = S.index.find(s => s.dataset === 'hypersim') || S.index[0];
    for (const [id, key] of Object.entries(KEYS)) { const el = $(id); if (el) el.querySelectorAll('button').forEach(b => b.onclick = () => setKey(key, b.dataset.v)); }
    syncControls(); gallery(); build();
  });
})();
