// Values transcribed from the paper (sec/5_experimental_setup.tex, Tab. main and Tab. ablation). null = depth-only / not reported.
// Column order per dataset: AbsRel, delta1, RMSE (m), PSNR (dB), SSIM.
const MAIN_TABLE = {
  datasets: ['Hypersim (held-out)', 'NYUv2 (zero-shot)', 'DIODE indoor (zero-shot)'],
  conditions: {
    hard:   { label: 'Hard: 1 PPP, SBR 0.01', rows: [
      ['full', 'Deep Boosting', [0.015, 98.2, 0.203, 32.1, 0.89, 0.009, 99.4, 0.116, 31.9, 0.91, 0.023, 97.5, 0.242, 35.4, 0.91]],
      ['full', 'Deka et al.†', [0.203, 67.1, 0.616, null, null, 0.112, 87.9, 0.409, null, null, 0.271, 57.6, 0.788, null, null]],
      ['full', 'SSDR', [0.271, 47.7, 1.108, null, null, 0.254, 46.5, 1.207, null, null, 0.313, 41.1, 1.202, null, null]],
      ['csph', 'Learned CSPH + Deep Boosting', [0.022, 97.3, 0.247, 25.7, 0.73, 0.014, 99.2, 0.140, 24.8, 0.77, 0.029, 96.8, 0.279, 29.2, 0.79]],
      ['csph', 'Learned CSPH + DDFN', [0.028, 96.3, 0.297, null, null, 0.019, 98.5, 0.204, null, null, 0.037, 95.9, 0.339, null, null]],
      ['ours', 'Ours (index only)', [0.031, 98.8, 0.167, 30.6, 0.89, 0.026, 99.7, 0.117, 30.1, 0.92, 0.033, 98.3, 0.175, 33.6, 0.91]],
      ['ours', 'Ours + count', [0.032, 98.9, 0.170, 33.3, 0.92, 0.026, 99.7, 0.117, 33.9, 0.95, 0.034, 98.3, 0.177, 36.4, 0.94]],
    ]},
    medium: { label: 'Medium: 2 PPP, SBR 0.5', rows: [
      ['full', 'Deep Boosting', [0.004, 99.7, 0.071, 26.4, 0.77, 0.004, 99.9, 0.049, 25.7, 0.79, 0.006, 99.4, 0.104, 29.9, 0.82]],
      ['full', 'Deka et al.†', [0.152, 77.4, 0.352, null, null, 0.113, 88.5, 0.295, null, null, 0.174, 72.2, 0.416, null, null]],
      ['full', 'SSDR', [0.139, 72.6, 1.005, null, null, 0.105, 79.9, 0.883, null, null, 0.121, 77.5, 0.947, null, null]],
      ['csph', 'Learned CSPH + Deep Boosting', [0.006, 99.5, 0.096, 25.3, 0.75, 0.004, 99.9, 0.045, 24.3, 0.77, 0.010, 98.8, 0.141, 28.6, 0.80]],
      ['csph', 'Learned CSPH + DDFN', [0.006, 99.4, 0.101, null, null, 0.005, 99.9, 0.046, null, null, 0.011, 98.7, 0.150, null, null]],
      ['ours', 'Ours (index only)', [0.012, 99.6, 0.079, 27.0, 0.82, 0.012, 99.9, 0.052, 27.5, 0.86, 0.015, 99.2, 0.103, 30.1, 0.85]],
      ['ours', 'Ours + count', [0.012, 99.6, 0.078, 28.0, 0.83, 0.012, 99.9, 0.054, 28.2, 0.87, 0.015, 99.3, 0.103, 31.0, 0.87]],
    ]},
    easy:   { label: 'Easy: 10 PPP, SBR 3', rows: [
      ['full', 'Deep Boosting', [0.002, 100.0, 0.027, 26.0, 0.80, 0.003, 100.0, 0.039, 23.7, 0.80, 0.003, 99.8, 0.052, 29.0, 0.83]],
      ['full', 'Deka et al.†', [0.139, 84.8, 0.307, null, null, 0.112, 90.3, 0.292, null, null, 0.177, 74.8, 0.414, null, null]],
      ['full', 'SSDR', [0.012, 98.5, 0.179, null, null, 0.007, 99.7, 0.069, null, null, 0.017, 97.9, 0.205, null, null]],
      ['csph', 'Learned CSPH + Deep Boosting', [0.004, 99.6, 0.073, 25.1, 0.77, 0.003, 100.0, 0.031, 23.0, 0.78, 0.008, 99.1, 0.117, 27.9, 0.81]],
      ['csph', 'Learned CSPH + DDFN', [0.005, 99.6, 0.076, null, null, 0.003, 99.9, 0.032, null, null, 0.009, 99.0, 0.124, null, null]],
      ['ours', 'Ours (index only)', [0.009, 99.8, 0.057, 27.8, 0.85, 0.011, 99.9, 0.046, 28.0, 0.88, 0.013, 99.5, 0.080, 30.4, 0.87]],
      ['ours', 'Ours + count', [0.009, 99.8, 0.055, 27.8, 0.85, 0.012, 99.9, 0.051, 28.4, 0.88, 0.013, 99.5, 0.079, 30.7, 0.88]],
    ]},
  }
};

// Ablation (50 held-out Hypersim frames). Rows the paper still lists as TBD are omitted, not filled in.
const ABLATION_TABLE = {
  hard:   [['Direct latent NAFNet', [0.035, 98.4, 0.197, 32.1, 0.90]], ['CSGM from Gaussian noise', [0.035, 98.7, 0.188, 32.6, 0.90]],
           ['Ours + count, continuous', [0.031, 98.8, 0.170, 33.2, 0.92]], ['Ours + count, M = 16,384', [0.032, 98.9, 0.170, 33.3, 0.92]]],
  medium: [['Direct latent NAFNet', [0.013, 99.4, 0.093, 26.9, 0.78]], ['CSGM from Gaussian noise', [0.012, 99.6, 0.078, 28.2, 0.81]],
           ['Ours + count, continuous', [0.011, 99.6, 0.075, 28.4, 0.84]], ['Ours + count, M = 16,384', [0.012, 99.6, 0.078, 28.0, 0.83]]],
  easy:   [['Direct latent NAFNet', [0.010, 99.6, 0.073, 26.9, 0.79]], ['CSGM from Gaussian noise', [0.009, 99.8, 0.056, 28.6, 0.83]],
           ['Ours + count, continuous', [0.008, 99.8, 0.053, 28.7, 0.86]], ['Ours + count, M = 16,384', [0.009, 99.8, 0.055, 27.8, 0.85]]],
};

(function () {
  const LOWER = [true, false, true, false, false];   // AbsRel, d1, RMSE, PSNR, SSIM
  const fmt = (v, j) => v == null ? '&ndash;' : (j === 1 || j === 3 ? v.toFixed(1) : (j === 4 ? v.toFixed(2) : v.toFixed(3)));
  function rank(rows, col, j) {
    const vals = [...new Set(rows.map(r => r[col]).filter(v => v != null))].sort((a, b) => LOWER[j] ? a - b : b - a);
    return v => v == null ? '' : v === vals[0] ? 'b' : v === vals[1] ? 'u' : '';
  }
  const deco = (s, k) => k === 'b' ? `<b>${s}</b>` : k === 'u' ? `<u>${s}</u>` : s;
  const HEAD5 = ['AbsRel&darr;', 'δ<sub>1</sub>&uarr;', 'RMSE&darr;', 'PSNR&uarr;', 'SSIM&uarr;'];

  function renderMain(cond) {
    const C = MAIN_TABLE.conditions[cond]; const vals = C.rows.map(r => r[2]);
    let h = '<table class="paper"><thead><tr class="top"><th></th>' + MAIN_TABLE.datasets.map(d => `<th colspan="5" class="grp">${d}</th>`).join('') + '</tr>';
    h += '<tr><th></th>' + MAIN_TABLE.datasets.map(() => '<th colspan="3" class="grp">Depth</th><th colspan="2" class="grp">Reflectivity</th>').join('') + '</tr>';
    h += '<tr><th class="l">Method</th>' + MAIN_TABLE.datasets.map(() => HEAD5.map(x => `<th>${x}</th>`).join('')).join('') + '</tr></thead><tbody>';
    const rk = []; for (let c = 0; c < 15; c++) rk.push(rank(vals, c, c % 5));
    for (const [cls, name, v] of C.rows) {
      h += `<tr class="${cls}"><td class="l">${cls === 'ours' ? '<b>' + name + '</b>' : name}</td>` + v.map((x, c) => `<td>${deco(fmt(x, c % 5), rk[c](x))}</td>`).join('') + '</tr>';
    }
    document.getElementById('mainTable').innerHTML = h + '</tbody></table>';
  }
  function renderAbl(cond) {
    const R = ABLATION_TABLE[cond]; const vals = R.map(r => r[1]); const rk = [0, 1, 2, 3, 4].map(j => rank(vals, j, j));
    let h = '<table class="paper"><thead><tr class="top"><th></th><th colspan="3" class="grp">Depth</th><th colspan="2" class="grp">Reflectivity</th></tr><tr><th class="l">Variant</th>' + HEAD5.map(x => `<th>${x}</th>`).join('') + '</tr></thead><tbody>';
    for (const [n, v] of R) h += `<tr><td class="l">${n}</td>` + v.map((x, j) => `<td>${deco(fmt(x, j), rk[j](x))}</td>`).join('') + '</tr>';
    document.getElementById('ablTable').innerHTML = h + '</tbody></table>';
  }
  function tabs(id, fn) {
    const el = document.getElementById(id);
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.c); }));
  }
  document.addEventListener('DOMContentLoaded', () => { renderMain('hard'); renderAbl('hard'); tabs('mainTabs', renderMain); tabs('ablTabs', renderAbl); });
})();
