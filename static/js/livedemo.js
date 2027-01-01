// Live Coded SP-LiDAR demo (Gradio app running the real model).
// ONE place to change the URL:
//   - during review: the app runs locally (Desktop\BitSP-LiDAR demo\run_demo.bat) at http://127.0.0.1:7860
//   - after review: set it to the public Space, e.g. 'https://hashankavinga-bitsp-lidar-demo.hf.space'
//     (the embeddable URL of huggingface.co/spaces/hashankavinga/BitSP-LiDAR-demo)
const LIVE_DEMO_URL = 'http://127.0.0.1:7860';

(function () {
  const frameBox = document.getElementById('liveFrameBox');
  const offBox = document.getElementById('liveOff');
  const status = document.getElementById('liveStatus');
  const retry = document.getElementById('liveRetry');
  const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(LIVE_DEMO_URL);
  document.querySelectorAll('.live-demo-link').forEach(a => { a.href = LIVE_DEMO_URL; });
  const openLink = document.getElementById('liveOpen');

  function show(on) {
    frameBox.style.display = on ? '' : 'none';
    offBox.style.display = on ? 'none' : '';
    openLink.style.display = on ? '' : 'none';
    if (on && !frameBox.querySelector('iframe')) {
      const f = document.createElement('iframe');
      f.src = LIVE_DEMO_URL; f.title = 'Coded SP-LiDAR live demo'; f.loading = 'lazy';
      f.allow = 'clipboard-write'; f.className = 'live-frame';
      frameBox.appendChild(f);
    }
  }
  async function probe() {
    status.textContent = 'Checking whether the live demo is running...';
    try {
      // no-cors: an opaque response still proves the server answered; a network error means it is down
      await fetch(LIVE_DEMO_URL + '/', { mode: 'no-cors', cache: 'no-store' });
      status.textContent = 'Connected to the live demo at ' + LIVE_DEMO_URL + '.';
      show(true);
    } catch (e) {
      status.textContent = isLocal
        ? 'The live demo is not running right now.'
        : 'The live demo is not reachable right now (it may be waking up; try again in a minute).';
      show(false);
    }
  }
  retry.addEventListener('click', probe);
  probe();
})();
