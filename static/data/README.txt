Precomputed data for the interactive explorer (generated 2026-12-06 from saved predictions on Gilbreth; nothing re-run by a network).

Sources (read-only):
  Hypersim held-out 50 : latent_diffusion_qulidar_figures/hypersim_heldout50_384x512_20261110/predictions/<key>_<cond>[_<method>].npz
  NYUv2 best-50        : nyu_best50_20261109/methods/<method>/predictions/frame_XXXX_<cond>.npz (GT: methods/ours/predictions/gt_XXXX.npz)
  DIODE indoor 50      : diode_diverse50_20261109/baselines/<method>/predictions/<stem>_<cond>.npz
  Ours (+count / index-only) on NYU/DIODE: ablation_t2i_photon_20261110/{no_t2i,no_photon}/predictions/
  RGB: download_images_20261113/result_images_20261113/<set>/<frame>/rgb.png

Method keys: no_photon = Ours (index only, 3.5 bpp); ours = Ours + count; tpami = Deep Boosting (full histogram);
csph_tpami = Learned CSPH + Deep Boosting; ddfn = Learned CSPH + DDFN; ssp = Deka et al. (cond. DDPM);
mf = per-pixel log-matched filter computed for this page from the (re-)simulated histogram.

Per scene (scenes/<dataset>_<name>/):
  rgb.jpg, thumb.jpg, gt_depth.jpg (viridis 1-5 m, invalid black), gt_refl.jpg, mask.png (256x192 valid mask),
  gt_depth_num.png and <cond>/<method>_depth_num.png : 256x192 depth, uint16 millimetres in R (high byte) and G (low byte).
  <cond>/<method>_depth.jpg (viridis 1-5 m), <cond>/<method>_refl.jpg (gray 0-1 after the paper's gain+offset fit),
  <cond>/counts.jpg (photon count map), <cond>/photons.bin: little-endian uint16 stream; for each grid pixel (row-major,
  grid in index.json) one count n followed by n photon time-bin indices (0..1023).
index.json: per scene/condition metrics (absrel, d1 %, rmse m, mae m, psnr dB) computed at full 384x512 on valid GT pixels,
  plus exact_histogram (true if the re-simulated histogram matched the stored SHA-256 of the evaluation histogram).
pulse.json: measured hardware pulse (bin_mass, first_bin_center_bins) from calibration/scene2_top10_same_depth_native_sum4_1024_bin_pulse_smooth.json.
