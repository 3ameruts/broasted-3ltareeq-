# Voice-over cut of «جديدنا!»: the Hamsa recording (audio/vo/hamsa.wav, kept out of the repo) is split into its 14 lines
# (word timestamps from faster-whisper, refined to the quietest point), each line is made livelier (faster, a touch higher,
# long pauses tightened, presence + air EQ, compression) and placed on its moment in the picture; the crowd/applause
# effects (public/audio.wav) duck under the voice and come back between lines.
# usage: /root/.studio/bin/python audio/vo_mix.py   → public/audio-vo.wav
import json, os, subprocess, tempfile
import numpy as np, soundfile as sf, pyloudnorm as pyln, librosa
from pedalboard import Pedalboard, Compressor, HighpassFilter, HighShelfFilter, PeakFilter, Reverb
from scipy.signal import resample_poly, butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
TM = json.load(open(os.path.join(HERE, '../src/timing.json'))); B, DROP, TOTAL = TM['beat'], TM['drop'], TM['duration']
b = lambda n: DROP + n * B

vo, vsr = sf.read(os.path.join(HERE, 'vo', 'hamsa.wav'), dtype='float32'); vo = vo if vo.ndim == 1 else vo.mean(1)
words = json.load(open(os.path.join(HERE, 'vo', 'words.json')))
# the first word of each line, in order (as the transcriber spells them)
STARTS = ['عندنا', 'جاهزين', 'جديدنا', 'صار', 'وجبتك', 'توصيل', 'تصفح', 'حار', 'ضيفها', 'وهيك', 'الفرع', 'وإحنا', 'أطلب', 'برستد']
idx, k = [], 0
for s in STARTS:
    while not words[k][0].startswith(s): k += 1
    idx.append(k); k += 1
frame = int(vsr * .02); e = np.sqrt(np.convolve(vo ** 2, np.ones(frame) / frame, 'same'))
def quietest(a, z):
    a, z = max(0, int(vsr * a)), min(len(vo), int(vsr * z)); return (a + int(np.argmin(e[a:z]))) / vsr
cuts = [0.0] + [quietest(words[i][1] - .4, words[i][1] + .12) for i in idx[1:]] + [len(vo) / vsr]
lines = []
for a, z in zip(cuts[:-1], cuts[1:]):
    seg = vo[int(vsr * a):int(vsr * z)]
    iv = librosa.effects.split(seg, top_db=38, frame_length=512, hop_length=128)
    # tighten: keep every spoken part, squeeze the pauses inside a line to at most 0.12 s
    parts = []
    for j, (p0, p1) in enumerate(iv):
        parts.append(seg[max(0, p0 - int(vsr * .02)):min(len(seg), p1 + int(vsr * .03))])
        if j < len(iv) - 1: parts.append(np.zeros(int(vsr * min(.12, (iv[j + 1][0] - p1) / vsr)), np.float32))
    lines.append(np.concatenate(parts))

# where each line starts in the picture (just as its moment lands)
TARGET = [.1, b(-2) + .02, DROP - .04, b(4) - .12, b(8) + .45, b(12.5) - .15, b(18) + .1, b(25) + .02, b(30) + .02, b(39) + .3, b(44) + .2, b(50) + .1, b(56) + .2, b(60) + .05]
def energize(x, tempo):
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d, 'i.wav'), os.path.join(d, 'o.wav'); sf.write(i, x, vsr)
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', i, '-af', f'rubberband=tempo={tempo:.3f}:pitch=1.03:formant=preserved:transients=crisp',
                        '-ar', str(SR), '-ac', '1', o], check=True)
        return sf.read(o, dtype='float32')[0]
placed, prev_end = [], 0.0
for i, x in enumerate(lines):
    slot = (TARGET[i + 1] if i + 1 < len(TARGET) else TOTAL - .4) - TARGET[i] - .1
    tempo = min(1.25, max(1.1, (len(x) / vsr) / slot))
    y = energize(x, tempo); start = max(TARGET[i], prev_end + .08); prev_end = start + len(y) / SR
    placed.append((start, y)); print('line %2d  %-8s at %6.2f  len %.2fs  tempo %.2f%s' % (i + 1, STARTS[i], start, len(y) / SR, tempo, '  (late %.2fs)' % (start - TARGET[i]) if start > TARGET[i] + .01 else ''))

n = int(SR * TOTAL); voice = np.zeros(n, np.float32)
for s, y in placed: a = int(SR * s); voice[a:a + len(y)] += y[:n - a]
# presence + "air": the recording is 16 kHz (nothing above 8 kHz), so a little top end is regenerated from the 3–8 kHz band
hp = sosfilt(butter(4, 3000, 'hp', fs=SR, output='sos'), voice); air = sosfilt(butter(4, 8000, 'hp', fs=SR, output='sos'), np.tanh(6 * hp)) * .18
voice = voice + air.astype(np.float32)
chain = Pedalboard([HighpassFilter(90), PeakFilter(300, -2.5, .9), PeakFilter(3200, 3.5, .8), HighShelfFilter(cutoff_frequency_hz=7000, gain_db=3.0),
                    Compressor(threshold_db=-22, ratio=4, attack_ms=3, release_ms=80), Reverb(room_size=.12, wet_level=.05, dry_level=1.0, width=.6)])
voice = chain(voice[None, :], SR)[0]
meter = pyln.Meter(SR); voice = pyln.normalize.loudness(voice, meter.integrated_loudness(voice), -16.0)
voice2 = np.stack([voice, voice], 1)

bed, bsr = sf.read(os.path.join(HERE, '../public/audio.wav'), dtype='float32'); assert bsr == SR
bed = np.pad(bed, ((0, max(0, n - len(bed))), (0, 0)))[:n]
# duck the effects under the voice: fast attack, ~300 ms release, up to -9 dB
env = np.sqrt(np.convolve(voice ** 2, np.ones(int(SR * .03)) / int(SR * .03), 'same')); thr = np.percentile(env[env > 1e-4], 60)
target = 1 - .65 * np.clip(env / thr, 0, 1); g = np.empty_like(target); cur = 1.0; att, rel = np.exp(-1 / (SR * .03)), np.exp(-1 / (SR * .3))
for i, v in enumerate(target): cur = v + (cur - v) * (att if v < cur else rel); g[i] = cur
mix = bed * g[:, None] * .9 + voice2

c = 10 ** (-3.4 / 20)
for _ in range(6):
    mix = pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -14.0); mix = c * np.tanh(mix / c)
    tp = np.abs(resample_poly(mix, 4, 1, axis=0)).max()
    if tp <= 10 ** (-3.0 / 20) and abs(meter.integrated_loudness(mix) + 14) < .3: break
f = int(SR * .5); mix[-f:] *= np.linspace(1, 0, f)[:, None]
out = os.path.join(HERE, '../public/audio-vo.wav'); sf.write(out, mix.astype(np.float32), SR, subtype='PCM_24')
print('master ->', out, '| LUFS %.1f | true peak %.1f dBTP' % (meter.integrated_loudness(mix), 20 * np.log10(tp)))
