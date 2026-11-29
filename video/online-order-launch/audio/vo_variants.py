# Tries several clean-up chains on the voice note and scores each with DNSMOS (Microsoft's neural speech-quality
# estimator: SIG = voice quality, BAK = background, OVRL = overall, 1–5). The best chain is used for the voice-over.
import sys, numpy as np, soundfile as sf, noisereduce as nr, librosa
from nara_wpe.wpe import wpe
from nara_wpe.utils import stft, istft
from pedalboard import Pedalboard, Compressor, HighpassFilter, PeakFilter, HighShelfFilter
from speechmos import dnsmos

src = sys.argv[1]
y, sr = sf.read(src, dtype='float64'); y = y if y.ndim == 1 else y.mean(1)
def wpe_(x, taps, its):
    Y = stft(x[None, :], size=1024, shift=256).transpose(2, 0, 1); Z = wpe(Y, taps=taps, delay=3, iterations=its, statistics_mode='full')
    return istft(Z.transpose(1, 2, 0), size=1024, shift=256)[0][:len(x)]
def eq(x, clear=False):
    fx = [HighpassFilter(80), PeakFilter(300, -2.5, 1.0), PeakFilter(3000, 2.0 if not clear else 3.0, 1.0)]
    if clear: fx += [PeakFilter(180, -1.5, .8), HighShelfFilter(cutoff_frequency_hz=5000, gain_db=2.5)]
    fx += [Compressor(threshold_db=-22, ratio=2, attack_ms=15, release_ms=150)]
    return Pedalboard(fx)(x[None, :].astype(np.float32), sr)[0].astype(np.float64)
V = {
    'raw':                y,
    'eq':                 eq(y),
    'eq_clear':           eq(y, True),
    'nr_light':           eq(nr.reduce_noise(y=y, sr=sr, stationary=True, prop_decrease=.35)),
    'wpe_light':          eq(wpe_(y, 8, 2)),
    'wpe_light_clear':    eq(wpe_(y, 8, 2), True),
    'current':            eq(nr.reduce_noise(y=wpe_(y, 10, 3), sr=sr, stationary=True, prop_decrease=.5)),
    'wpe_strong_clear':   eq(wpe_(y, 14, 5), True),
}
def score(x):
    x16 = librosa.resample(x / (np.abs(x).max() + 1e-9) * .5, orig_sr=sr, target_sr=16000)
    r = dnsmos.run(x16.astype(np.float32), sr=16000); return r['ovrl_mos'], r['sig_mos'], r['bak_mos']
res = []
for k, x in V.items():
    o, s_, b_ = score(x); res.append((o, s_, b_, k)); sf.write(f'audio/vo/var_{k}.wav', (x / (np.abs(x).max() + 1e-9) * .89).astype(np.float32), sr)
for o, s_, b_, k in sorted(res, reverse=True): print('%-18s overall %.2f | voice %.2f | background %.2f' % (k, o, s_, b_))
