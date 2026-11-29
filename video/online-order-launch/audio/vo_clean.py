# Cleans a phone voice note for the voice-over, chosen by measurement (audio/vo_variants.py, DNSMOS): heavy denoise and
# dereverb smeared the voice, so the chain is light: clarity EQ + gentle compression + a SOFT expander that lowers the
# room tail after each word (at most 10 dB, smooth, so it never chops). No gate, no pitch/time change, no reverb.
# usage: /root/.studio/bin/python audio/vo_clean.py in.wav out.wav
import sys, numpy as np, soundfile as sf
from pedalboard import Pedalboard, Compressor, HighpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter

src, out = sys.argv[1], sys.argv[2]
y, sr = sf.read(src, dtype='float32'); y = y if y.ndim == 1 else y.mean(1)
# smooth & warm (measured against the raw recording: warmth kept, nasal band -0.8 dB, presence only +1.6 dB, dynamics kept)
y = Pedalboard([HighpassFilter(70), LowShelfFilter(cutoff_frequency_hz=220, gain_db=1.5), PeakFilter(1000, -1.5, 1.0), PeakFilter(3000, 1.0, 1.0),
                HighShelfFilter(cutoff_frequency_hz=6000, gain_db=1.0), Compressor(threshold_db=-24, ratio=1.6, attack_ms=20, release_ms=200)])(y[None, :], sr)[0]
# soft expander (tuned by measurement: echo -3 dB, no dips in speech): below speech-12 dB the level is pulled down,
# never more than 10 dB; opens in 4 ms, closes in 70 ms
w = int(sr * .02); env = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')) + 1e-9
speech = np.percentile(20 * np.log10(env), 85); thr = 10 ** ((speech - 12) / 20)
target = np.clip((env / thr) ** .6, 10 ** (-6 / 20), 1.0)
g = np.empty_like(target); cur = 1.0; up, down = np.exp(-1 / (sr * .004)), np.exp(-1 / (sr * .12))
for i, v in enumerate(target): cur = v + (cur - v) * (up if v > cur else down); g[i] = cur
y = y * g
y = y / (np.abs(y).max() + 1e-9) * .89
sf.write(out, y, sr, subtype='PCM_24'); print('clean ->', out)
