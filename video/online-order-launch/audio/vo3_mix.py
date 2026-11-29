# Voice-over cut of «جديدنا!» with the second recording (the merged script; WhatsApp voice note, kept out of the repo):
# audio/vo_clean.py removes the room echo and noise → audio/vo/ptt2_clean.wav; here each of its 14 phrases (found from the
# pauses) is placed, at its natural speed, on its moment in the picture, over the voice-friendly effects
# (VOFX=1 audio/mix.py → public/audio-fx-vo.wav), which duck under the voice.
# usage: /root/.studio/bin/python audio/vo3_mix.py   → public/audio-vo.wav
import json, os
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
TM = json.load(open(os.path.join(HERE, '../src/timing.json'))); B, DROP, TOTAL = TM['beat'], TM['drop'], TM['duration']
b = lambda n: DROP + n * B
vo, vsr = sf.read(os.path.join(HERE, 'vo', 'ptt2_clean.wav'), dtype='float32'); assert vsr == SR

# the phrases in the recording (seconds, from the pauses) → where each one starts in the picture
NEXT = 0  # "right after the previous phrase" (for phrases said in one breath)
LINES = [
    ((0.38, 2.12), .05,               'عنّا خبر كثير حلو'),
    ((2.35, 3.33), DROP - .05,        'جديدنا!'),
    ((3.33, 4.28), b(2) - .1,         'من بروستد عالطريق'),
    ((4.74, 6.18), b(4),              'صار بإمكانك تطلب أونلاين'),
    ((6.46, 8.90), b(8) + .2,         'ووجبتك المفضلة صارت أقرب من أي وقت'),
    ((9.35, 10.18), b(13.5) - .05,    'توصيل لباب البيت،'),         # the chips now appear with these words
    ((10.38, 11.42), b(15.5) - .05,   'أو استلام من الفرع،'),
    ((11.63, 12.75), b(17.75) - .05,  'وكاش أو كليك'),
    ((13.40, 15.54), b(20) + .1,      'تصفّح المنيو، واختار وجبتك'),
    ((15.99, 18.63), b(27) + .02,     'حار، عادي، أو قسّمها على كيفك'),
    ((19.21, 23.13), b(32) + .02,     'ضيفها للسلة، اسمك وعنوانك، وأكّد طلبك بثواني'),
    ((23.71, 26.43), b(41) + .05,     'انبعت الطلب... ووصل للفرع فوراً'),
    ((27.29, 29.97), b(46) + 1.3,     'تم تأكيد طلبك، وبتتابعه لحظة بلحظة'),
    ((30.41, 32.69), b(52) + .1,      'وإحنا منجهزلك ياه أكيد فريش'),
    ((33.05, 35.31), b(60) + .2,      'اطلب أونلاين واستمتع بوجبتك'),
    ((35.65, 36.69), b(65) + .05,     'بروستد عالطريق'),
    ((37.00, 38.44), b(65.5) + .5,    'اطلب أونلاين هلأ'),
]
import librosa
# editing: one cut point between every two phrases (the quietest moment between them), so no audio is ever used twice;
# each clip keeps its natural pauses, gets 120 ms of lead-in and 220 ms of tail (in silence), and 8 ms fades at the cuts
w20 = int(SR * .02); ENV = np.sqrt(np.convolve(vo ** 2, np.ones(w20) / w20, 'same'))
def quietest(a, z): a, z = int(SR * a), int(SR * z); return (a + int(np.argmin(ENV[a:z]))) / SR if z > a else a / SR
spans = [l[0] for l in LINES]
cuts = [0.0] + [quietest(spans[k][1] - .02, spans[k + 1][0] + .02) if spans[k + 1][0] - spans[k][1] > .04 else spans[k][1] for k in range(len(spans) - 1)] + [len(vo) / SR]
def clip(k):
    a, z = int(SR * cuts[k]), int(SR * cuts[k + 1]); x = vo[a:z].copy()
    iv = librosa.effects.split(x, top_db=40, frame_length=1024, hop_length=256)
    if len(iv): x = x[max(0, iv[0][0] - int(SR * .12)):min(len(x), iv[-1][1] + int(SR * .22))]
    f = int(SR * .008); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); return x

n = int(SR * TOTAL); voice = np.zeros(n, np.float32); prev = 0.0
for k, ((a, z), at, text) in enumerate(LINES):
    x = clip(k); start = prev + .02 if at == NEXT else max(at, prev + .06); prev = start + len(x) / SR
    i = int(SR * start); voice[i:i + len(x)] += x[:n - i]
    print('%-34s at %6.2f – %6.2f%s' % (text, start, prev, '  (late %.2fs)' % (start - at) if at != NEXT and start > at + .01 else ''))
meter = pyln.Meter(SR); voice = pyln.normalize.loudness(voice, meter.integrated_loudness(voice), float(os.environ.get('VOICE_LUFS', -13.0)))

bed, bsr = sf.read(os.path.join(HERE, '../public/audio-fx-vo.wav'), dtype='float32'); assert bsr == SR
bed = np.pad(bed, ((0, max(0, n - len(bed))), (0, 0)))[:n]
# duck the effects under the voice (fast attack, ~350 ms release, up to about -10 dB)
w = int(SR * .03); env = np.sqrt(np.convolve(voice ** 2, np.ones(w) / w, 'same')); thr = np.percentile(env[env > 1e-4], 50)
target = 1 - .7 * np.clip(env / thr, 0, 1); g = np.empty_like(target); cur = 1.0; att, rel = np.exp(-1 / (SR * .025)), np.exp(-1 / (SR * .35))
for i, v in enumerate(target): cur = v + (cur - v) * (att if v < cur else rel); g[i] = cur
# spectral ducking: the effects give way most in the voice's band (250 Hz–5 kHz) and only a little below/above it
from scipy.signal import butter, sosfiltfilt
lo = sosfiltfilt(butter(4, 250, 'lp', fs=SR, output='sos'), bed, axis=0); hi = sosfiltfilt(butter(4, 5000, 'hp', fs=SR, output='sos'), bed, axis=0); mid = bed - lo - hi
k = (1 - g) / .7                                   # 0..1 how much the voice is speaking
DL, DM, BG = float(os.environ.get('DUCK_LOHI', .95)), float(os.environ.get('DUCK_MID', .97)), float(os.environ.get('BED_GAIN', .5))  # chosen by DNSMOS while speaking
mix = (lo * (1 - DL * k)[:, None] + mid * (1 - DM * k)[:, None] + hi * (1 - DL * k)[:, None]) * BG + np.stack([voice, voice], 1)

# master: transparent peak limiter (look-ahead, only the rare peaks are turned down; no soft-clip density on the voice)
from scipy.ndimage import maximum_filter1d
def limit(x, ceil_db=-2.0):
    ceil = 10 ** (ceil_db / 20); pk = maximum_filter1d(np.abs(x).max(1), size=int(SR * .004)) * 1.06
    need = np.minimum(1.0, ceil / (pk + 1e-9)); g = np.empty_like(need); cur = 1.0; rel = np.exp(-1 / (SR * .08))
    for i in range(len(need)): cur = need[i] if need[i] < cur else need[i] + (cur - need[i]) * rel; g[i] = cur
    return x * g[:, None]
for _ in range(4):
    mix = pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -14.0); mix = limit(mix)
    if abs(meter.integrated_loudness(mix) + 14) < .3: break
tp = np.abs(resample_poly(mix, 4, 1, axis=0)).max()
f = int(SR * .15); mix[-f:] *= np.linspace(1, 0, f)[:, None]  # short: the last word ends close to the end
out = os.environ.get('VO_OUT') or os.path.join(HERE, '../public/audio-vo.wav'); sf.write(out, mix.astype(np.float32), SR, subtype='PCM_24')
print('master ->', out, '| LUFS %.1f | true peak %.1f dBTP' % (meter.integrated_loudness(mix), 20 * np.log10(tp)))
