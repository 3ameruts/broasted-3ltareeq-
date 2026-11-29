# Voice-over cut of «جديدنا!» with a real recorded voice (WhatsApp voice note, kept out of the repo):
# audio/vo_clean.py removes the room echo and noise → audio/vo/ptt_clean.wav; here each of its 14 phrases (found from the
# pauses) is placed, at its natural speed, on its moment in the picture, over the voice-friendly effects
# (VOFX=1 audio/mix.py → public/audio-fx-vo.wav), which duck under the voice.
# usage: /root/.studio/bin/python audio/vo2_mix.py   → public/audio-vo.wav
import json, os
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
TM = json.load(open(os.path.join(HERE, '../src/timing.json'))); B, DROP, TOTAL = TM['beat'], TM['drop'], TM['duration']
b = lambda n: DROP + n * B
vo, vsr = sf.read(os.path.join(HERE, 'vo', 'ptt_clean.wav'), dtype='float32'); assert vsr == SR

# the phrases in the recording (seconds, from the pauses) → where each one starts in the picture
LINES = [
    ((1.99, 3.44), .05,              'عندنا خبر كثير حلو'),
    ((3.93, 4.52), DROP - .05,       'جديدنا!'),
    ((5.03, 6.40), b(2) - .15,       'أكيد من بروستد عالطريق'),
    ((6.85, 7.93), b(4),             'صار فيك تطلب أونلاين'),
    ((8.39, 10.86), b(8) + .65,      'وجبتك المفضلة صارت أقرب من أي وقت'),
    ((11.64, 12.62), b(18) + .1,      'اختار وجبتك من المنيو'),
    ((13.02, 15.14), b(25) + .02,    'حار، عادي، أو قسّمها على كيفك'),
    ((15.80, 16.57), b(30) + .02,    'ضيفها للسلة'),
    ((16.91, 17.95), b(36) + .02,    'أكّد طلبك بثواني'),
    ((18.60, 19.94), b(39) + .4,     'طلبك بيوصل للفرع فوراً'),
    ((20.35, 21.70), b(44) + .3,     'وبتتابعه لحظة بلحظة'),
    ((22.27, 24.38), b(50) + .1,     'وإحنا منجهزلك ياه طبعاً فريش'),
    ((24.71, 25.47), b(60) + .05,    'بروستد عالطريق'),
    ((25.82, 27.15), b(60.5) + .05,  'اطلب أونلاين هلأ'),
]
def clip(a, z):
    x = vo[int(SR * max(0, a - .06)):int(SR * (z + .12))].copy()
    f = int(SR * .012); x[:f] *= np.linspace(0, 1, f); x[-f * 4:] *= np.linspace(1, 0, f * 4); return x

n = int(SR * TOTAL); voice = np.zeros(n, np.float32); prev = 0.0
for (a, z), at, text in LINES:
    x = clip(a, z); start = max(at, prev + .06); prev = start + len(x) / SR
    i = int(SR * start); voice[i:i + len(x)] += x[:n - i]
    print('%-34s at %6.2f – %6.2f%s' % (text, start, prev, '  (late %.2fs)' % (start - at) if start > at + .01 else ''))
meter = pyln.Meter(SR); voice = pyln.normalize.loudness(voice, meter.integrated_loudness(voice), -15.0)

bed, bsr = sf.read(os.path.join(HERE, '../public/audio-fx-vo.wav'), dtype='float32'); assert bsr == SR
bed = np.pad(bed, ((0, max(0, n - len(bed))), (0, 0)))[:n]
# duck the effects under the voice (fast attack, ~350 ms release, up to about -10 dB)
w = int(SR * .03); env = np.sqrt(np.convolve(voice ** 2, np.ones(w) / w, 'same')); thr = np.percentile(env[env > 1e-4], 50)
target = 1 - .7 * np.clip(env / thr, 0, 1); g = np.empty_like(target); cur = 1.0; att, rel = np.exp(-1 / (SR * .025)), np.exp(-1 / (SR * .35))
for i, v in enumerate(target): cur = v + (cur - v) * (att if v < cur else rel); g[i] = cur
mix = bed * g[:, None] * .85 + np.stack([voice, voice], 1)

c = 10 ** (-4.2 / 20)
for _ in range(6):
    mix = pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -14.0); mix = c * np.tanh(mix / c)
    tp = np.abs(resample_poly(mix, 4, 1, axis=0)).max()
    if tp <= 10 ** (-3.8 / 20) and abs(meter.integrated_loudness(mix) + 14) < .3: break
f = int(SR * .5); mix[-f:] *= np.linspace(1, 0, f)[:, None]
out = os.path.join(HERE, '../public/audio-vo.wav'); sf.write(out, mix.astype(np.float32), SR, subtype='PCM_24')
print('master ->', out, '| LUFS %.1f | true peak %.1f dBTP' % (meter.integrated_loudness(mix), 20 * np.log10(tp)))
