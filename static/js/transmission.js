// Transmission load: the same link carries three pipelines' payloads. Frame-sized chunks move through the link drawn
// to scale (length = bits per frame / link rate); the receiver shows a real reconstruction each time a frame arrives.
// Payload sizes are the paper's nominal bits per pixel; reconstructions are the saved predictions (hard condition).
(function () {
  const $ = id => document.getElementById(id);
  const PX = 384 * 512;                                         // pixels per frame
  const LANES = [
    { k: 'full', bpp: 8192, m: 'tpami', color: '--ink', name: 'Full histogram', sensor: 'no coding at the sensor',
      link: 'all 1,024 bins of every pixel', ground: 'Deep Boosting' },
    { k: 'csph', bpp: 256, m: 'csph_tpami', color: '--cmp-a', name: 'Learned CSPH', sensor: 'learned linear code',
      link: '32 numbers per 2&times;2 block', ground: 'Deep Boosting' },
    { k: 'ours', bpp: 3.5, m: 'no_photon', color: '--accent', name: 'Ours', sensor: 'nearest codeword in a codebook',
      link: 'one 14-bit index per 2&times;2 block', ground: 'codebook lookup + latent restoration' },
  ];
  const T = { rate: 100e6, t: 0, playing: true, visible: false, last: null };
  const fmtBits = b => b >= 1e9 ? (b / 1e9).toFixed(2) + ' Gb' : b >= 1e6 ? (b / 1e6).toFixed(b >= 1e8 ? 0 : 2) + ' Mb' : (b / 1e3).toFixed(0) + ' kb';
  const fmtTime = s => s >= 60 ? (s / 60).toFixed(1) + ' min' : s >= 1 ? s.toFixed(1) + ' s' : (s * 1000).toFixed(s >= 0.01 ? 0 : 1) + ' ms';

  function stats() {
    for (const L of LANES) {
      L.bitsFrame = L.bpp * PX; L.spf = L.bitsFrame / T.rate;
      L.el.querySelector('.tx-perframe').textContent = fmtBits(L.bitsFrame);
      L.el.querySelector('.tx-spf').textContent = fmtTime(L.spf);
    }
  }

  function draw() {
    const css = getComputedStyle(document.documentElement);
    for (const L of LANES) {
      const cv = L.cv, W = cv.clientWidth, H = cv.clientHeight, dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const col = css.getPropertyValue(L.color).trim() || '#2f2b27';
      const v = W / 1.5;                                         // px per second: a bit crosses the link drawing in 1.5 s
      const len = L.spf * v;                                     // chunk length of one frame, to scale
      c.fillStyle = css.getPropertyValue('--off').trim() || '#e4ded4'; c.fillRect(0, 0, W, H);
      // data that entered at time tau is at x = (t - tau) * v; frame k entered during [k spf, (k+1) spf]
      const tMin = T.t - W / v, kMin = Math.max(0, Math.floor(tMin / L.spf)), kMax = Math.floor(T.t / L.spf);
      const step = Math.max(1, Math.ceil((kMax - kMin + 1) / 600));  // cap the number of drawn chunks
      for (let k = kMin; k <= kMax; k += step) {
        const x0 = Math.max(0, (T.t - (k + 1) * L.spf) * v), x1 = Math.min(W, (T.t - k * L.spf) * v);
        if (x1 <= x0) continue;
        c.globalAlpha = k % 2 ? 0.55 : 0.85; c.fillStyle = col; c.fillRect(x0, 3, Math.max(1, x1 - x0 - (len > 3 ? 1 : 0)), H - 6);
        if (x1 - x0 > 70) { c.globalAlpha = 1; c.fillStyle = '#fff'; c.font = '600 11px "DM Sans", system-ui, sans-serif'; c.textBaseline = 'middle';
          c.fillText(`frame ${k + 1}${x1 - x0 > 150 ? ` · ${fmtBits(L.bitsFrame)}` : ''}`, x0 + 8, H / 2); }
      }
      c.globalAlpha = 1;
      // delivered when the last bit of a frame reaches the right end of the link
      const done = Math.max(0, Math.floor((T.t - W / v) / L.spf));
      if (done !== L.done) {
        L.done = done; L.el.querySelector('.tx-done').textContent = done.toLocaleString('en-US');
        const now = performance.now();
        if (done > 0 && (!L.swap || now - L.swap > 120)) {          // at most ~8 image swaps per second
          L.swap = now; const sc = T.scenes[(done - 1) % T.scenes.length];
          L.img.src = `./static/data/scenes/${sc.id}/hard/${L.m}_depth.jpg`; L.img.style.opacity = 1;
          L.el.querySelector('.tx-wait').hidden = true;
        }
      }
      const prog = T.t < W / v ? 0 : (((T.t - W / v) / L.spf) % 1);
      L.el.querySelector('.tx-prog i').style.width = (done === 0 && T.t < W / v ? 0 : prog * 100) + '%';
      if (done === 0) L.el.querySelector('.tx-wait').textContent = T.t < W / v ? 'waiting for frame 1' : `receiving frame 1: ${(prog * 100).toFixed(prog < 0.1 ? 1 : 0)}%`;
    }
  }

  function loop(ts) {
    if (T.last != null && T.playing && T.visible) T.t += Math.min(0.1, (ts - T.last) / 1000);
    T.last = ts; draw(); requestAnimationFrame(loop);
  }

  function reset() { T.t = 0; for (const L of LANES) { L.done = -1; L.swap = 0; L.img.style.opacity = 0; L.el.querySelector('.tx-wait').hidden = false; } }

  document.addEventListener('DOMContentLoaded', () => {
    const root = $('txLanes'); if (!root) return;
    T.scenes = (window.BITSP_INDEX || []).slice();
    root.innerHTML = `<div class="tx-cols" aria-hidden="true"><span><i class="fas fa-microchip"></i>Sensor end</span><span><i class="fas fa-satellite-dish"></i>Transmission link</span><span><i class="fas fa-server"></i>Ground station</span></div>` +
      LANES.map(L => `<div class="tx-lane" data-k="${L.k}">
        <div class="tx-sensor"><b>${L.name}</b><span>${L.sensor}</span></div>
        <div class="tx-mid"><canvas class="tx-link" aria-hidden="true"></canvas><div class="tx-prog"><i></i></div>
          <div class="tx-sends"><span>${L.link}</span><span><b class="tx-perframe"></b> per frame</span></div></div>
        <div class="tx-ground"><figure class="tx-rx"><img alt="Reconstruction delivered to the ground station"></figure>
          <div><b class="tx-spf"></b> per frame<span>${L.ground}</span><span class="tx-wait"></span><span class="tx-got">frames received: <b class="tx-done">0</b></span></div></div>
      </div>`).join('');
    const laneEls = root.querySelectorAll('.tx-lane');
    LANES.forEach((L, i) => { L.el = laneEls[i]; L.cv = L.el.querySelector('canvas'); L.img = L.el.querySelector('.tx-rx img'); });
    const rates = $('txRate');
    rates.querySelectorAll('button').forEach(b => b.onclick = () => {
      T.rate = +b.dataset.r; rates.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); stats(); reset();
    });
    const play = $('txPlay');
    T.playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const syncPlay = () => { play.innerHTML = T.playing ? '<i class="fas fa-pause"></i>Pause' : '<i class="fas fa-play"></i>Play'; };
    play.onclick = () => { T.playing = !T.playing; syncPlay(); }; syncPlay();
    $('txReset').onclick = reset;
    new IntersectionObserver(es => { T.visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(root);
    stats(); reset(); requestAnimationFrame(loop);
  });
})();
