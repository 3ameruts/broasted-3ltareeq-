# Cleans a phone voice note for the voice-over, chosen by measurement (audio/vo_variants.py, DNSMOS): heavy denoise and
# dereverb smeared the voice, so the chain is light: clarity EQ + gentle compression + a SOFT expander that lowers the
# room tail after each word (at most 10 dB, smooth, so it never chops). No gate, no pitch/time change, no reverb.
# usage: /root/.studio/bin/python audio/vo_clean.py in.wav out.wav
import sys, numpy as np, soundfile as sf
from pedalboard import Pedalboard, Compressor, HighpassFilter, PeakFilter, HighShelfFilter

src, out = sys.argv[1], sys.argv[2]
y, sr = sf.read(src, dtype='float32'); y = y if y.ndim == 1 else y.mean(1)
y = Pedalboard([HighpassFilter(80), PeakFilter(180, -1.5, .8), PeakFilter(300, -2.5, 1.0), PeakFilter(3000, 3.0, 1.0),
                HighShelfFilter(cutoff_frequency_hz=5000, gain_db=2.5), Compressor(threshold_db=-22, ratio=2, attack_ms=15, release_ms=150)])(y[None, :], sr)[0]
# soft expander (tuned by measurement: echo -3 dB, no dips in speech): below speech-12 dB the level is pulled down,
# never more than 10 dB; opens in 4 ms, closes in 70 ms
w = int(sr * .02); env = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')) + 1e-9
speech = np.percentile(20 * np.log10(env), 85); thr = 10 ** ((speech - 12) / 20)
target = np.clip((env / thr) ** .6, 10 ** (-10 / 20), 1.0)
g = np.empty_like(target); cur = 1.0; up, down = np.exp(-1 / (sr * .004)), np.exp(-1 / (sr * .07))
for i, v in enumerate(target): cur = v + (cur - v) * (up if v > cur else down); g[i] = cur
y = y * g
y = y / (np.abs(y).max() + 1e-9) * .89
sf.write(out, y, sr, subtype='PCM_24'); print('clean ->', out)
