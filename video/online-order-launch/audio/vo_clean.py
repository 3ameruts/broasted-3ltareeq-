# Cleans a phone voice note for the voice-over: removes room echo (WPE dereverberation), residual noise and reverb tails,
# then clarity EQ + gentle compression. No pitch shift, no time stretch, no added reverb.
# usage: /root/.studio/bin/python audio/vo_clean.py audio/vo/ptt48.wav audio/vo/ptt_clean.wav
import sys, numpy as np, soundfile as sf, noisereduce as nr
from nara_wpe.wpe import wpe
from nara_wpe.utils import stft, istft
from pedalboard import Pedalboard, Compressor, HighpassFilter, LowShelfFilter, PeakFilter, NoiseGate

src, out = sys.argv[1], sys.argv[2]
y, sr = sf.read(src, dtype='float64'); y = y if y.ndim == 1 else y.mean(1)
# 1) dereverberation (weighted prediction error): predicts the late reverb from past frames and subtracts it
size, shift = 1024, 256
Y = stft(y[None, :], size=size, shift=shift).transpose(2, 0, 1)            # (freq, channel, time)
Z = wpe(Y, taps=14, delay=3, iterations=5, statistics_mode='full')
d = istft(Z.transpose(1, 2, 0), size=size, shift=shift)[0][:len(y)]
# 2) residual noise and reverb tails (non-stationary spectral gating, gentle)
d = nr.reduce_noise(y=d, sr=sr, stationary=False, prop_decrease=.6, n_std_thresh_stationary=1.2)
# 3) clarity: cut the boxy room tone, a little presence, gate the tails between words, gentle compression
chain = Pedalboard([HighpassFilter(85), LowShelfFilter(cutoff_frequency_hz=160, gain_db=-1.5), PeakFilter(320, -3.0, 1.0), PeakFilter(3000, 2.5, 1.0),
                    NoiseGate(threshold_db=-45, ratio=3, attack_ms=2, release_ms=120), Compressor(threshold_db=-22, ratio=3, attack_ms=8, release_ms=120)])
d = chain(d[None, :].astype(np.float32), sr)[0]
d = d / (np.abs(d).max() + 1e-9) * .89
sf.write(out, d, sr, subtype='PCM_24'); print('clean ->', out)
