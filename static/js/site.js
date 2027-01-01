// Sidebar table of contents: highlight the section in view and slide the dot to it. Plus BibTeX copy.
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const toc = document.getElementById('toc'); if (!toc) return;
    const dot = toc.querySelector('.dot');
    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const targets = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    let cur = null;
    function spy() {
      const y = window.innerHeight * 0.3; let best = targets[0];
      for (const t of targets) if (t.getBoundingClientRect().top <= y) best = t;
      if ((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 4) best = targets[targets.length - 1];
      if (best === cur) return; cur = best;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + best.id));
      const on = links.find(a => a.classList.contains('on'));
      if (on && dot) dot.style.top = (on.offsetTop + on.offsetHeight / 2 - 3) + 'px';
      const nav = toc.parentElement;   // mobile: keep the active pill visible in the horizontal bar without moving the page
      if (on && window.innerWidth <= 900) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
    }
    window.addEventListener('scroll', spy, { passive: true }); window.addEventListener('resize', () => { cur = null; spy(); });
    spy();

    const cb = document.getElementById('copyBib'), bt = document.getElementById('bibText');
    if (cb && bt) cb.onclick = () => navigator.clipboard.writeText(bt.textContent).then(() => {
      const h = cb.innerHTML; cb.textContent = 'Copied'; setTimeout(() => { cb.innerHTML = h; }, 1400);
    });
  });
})();
// Method stepper: tabs switch between the three stage panels.
document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.getElementById('mstepTabs'); if (!tabs) return;
  const steps = [...document.querySelectorAll('.mstep')];
  tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    tabs.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    steps.forEach(s => { s.hidden = s.dataset.s !== b.dataset.s; });
  }));
  // architecture panels: click to zoom in place (2.2x), drag to pan, link to the full-size image
  document.querySelectorAll('.mfig').forEach(fig => {
    const bar = document.createElement('div'); bar.className = 'mfig-bar';
    bar.innerHTML = '<span class="mfig-hint">Click the figure to zoom in</span><a href="' + fig.getAttribute('href') + '" target="_blank" rel="noopener">Open full size &#8599;</a>';
    fig.after(bar);
    const hint = bar.querySelector('.mfig-hint');
    let down = null, moved = false;
    fig.addEventListener('dragstart', e => e.preventDefault());
    fig.addEventListener('pointerdown', e => { if (!fig.classList.contains('zoomed') || e.pointerType !== 'mouse') return; down = { x: e.clientX, y: e.clientY, sl: fig.scrollLeft }; moved = false; fig.classList.add('dragging'); });
    window.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 3) moved = true; fig.scrollLeft = down.sl - dx; });
    window.addEventListener('pointerup', () => { down = null; fig.classList.remove('dragging'); });
    fig.addEventListener('click', e => {
      e.preventDefault();
      if (moved) { moved = false; return; }
      const img = fig.querySelector('img'), r = fig.getBoundingClientRect(), fx = (e.clientX - r.left + fig.scrollLeft) / img.offsetWidth;
      const z = fig.classList.toggle('zoomed');
      hint.textContent = z ? 'Drag or scroll sideways to pan · click to zoom out' : 'Click the figure to zoom in';
      if (z) requestAnimationFrame(() => setTimeout(() => { fig.scrollLeft = fx * img.offsetWidth - fig.clientWidth / 2; }, 260));
    });
  });
});

// Muted animations: load and play only while on screen (left paused for visitors who prefer reduced motion).
document.addEventListener('DOMContentLoaded', () => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause();
  }), { threshold: 0.35 });
  document.querySelectorAll('video.inview').forEach(v => io.observe(v));
});
