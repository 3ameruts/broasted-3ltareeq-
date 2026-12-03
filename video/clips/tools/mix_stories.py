# Sound for the story versions — no music, no instruments, no tonal effects. 'own' = the clip's own kitchen sound;
# 'kitchen' = the source had music, so it is replaced by a quiet hot-oil sizzle bed. On top: the title lands (soft whoosh,
# paper, pop, a small sparkle) and the order strip pops in. Master -14 LUFS, true peak ≤ -2 dBTP.
# usage: /root/.studio/bin/python tools/mix_stories.py   → public/audio/<id>.wav
import os, re, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.ndimage import maximum_filter1d
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); SR = 48000
SFX = os.path.join(ROOT, '../online-order-launch/audio')
def load(p, ss=0, t=None):
    cmd = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-ss', str(ss)] + (['-t', str(t)] if t else []) + ['-i', p, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def trim(x, db=-40): a = np.abs(x).max(1); i = int(np.argmax(a > a.max() * 10 ** (db / 20))); return x[max(0, i - int(SR * .003)):]
def fade(x, a=.004, r=.05):
    x = x.copy(); n = len(x); ka, kr = min(n, int(SR * a)), min(n, int(SR * r)); x[:ka] *= np.linspace(0, 1, ka)[:, None]; x[n - kr:] *= np.linspace(1, 0, kr)[:, None]; return x
def rms(x, t=-18): return x * (10 ** (t / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
SRC = {l.split('\t')[0]: l.rstrip('\n').split('\t') for l in open(os.path.join(SFX, 'sfx_sources.tsv'), encoding='utf8') if l.strip() and not l.startswith('#')}
path = lambda n: os.path.join(SFX, 'mixkit', f'{SRC[n][1]}.{SRC[n][3]}')
S = {n: fade(rms(trim(load(path(n)))), .002, .03) for n in ['whoosh', 'pop', 'hardpop', 'paperflick', 'sparkle']}
GAIN = dict(whoosh=.28, pop=.4, hardpop=.4, paperflick=.42, sparkle=.22)
oil = rms(load(path('fry'), 2, 20), -18)
ts = open(os.path.join(ROOT, 'src/stories.ts'), encoding='utf8').read()
stories = [dict(id=m.group(1), src=m.group(2), seconds=float(m.group(3)), cover='cover: true' in m.group(4), audio=re.search(r"audio: '(\w+)'", m.group(4)).group(1))
           for m in re.finditer(r"\{ id: '(\w+)', src: '([^']+)', seconds: ([\d.]+)(.*?)\},?\n", ts)]
meter = pyln.Meter(SR)
def limit(x, ceil_db=-3.0):
    ceil = 10 ** (ceil_db / 20); pk = maximum_filter1d(np.abs(x).max(1), size=int(SR * .004)) * 1.06
    need = np.minimum(1.0, ceil / (pk + 1e-9)); g = np.empty_like(need); cur = 1.0; rel = np.exp(-1 / (SR * .08))
    for i in range(len(need)): cur = need[i] if need[i] < cur else need[i] + (cur - need[i]) * rel; g[i] = cur
    return x * g[:, None]
os.makedirs(os.path.join(ROOT, 'public/audio'), exist_ok=True)
for s in stories:
    n = int(SR * s['seconds'])
    if s['audio'] == 'own':
        raw = os.path.join(ROOT, 'raw', os.path.basename(s['src']).replace('_t.mp4', '.MOV').replace('.mp4', '.MOV'))
        bed = load(raw)[:n]; bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))
        bed = limit(pyln.normalize.loudness(bed, meter.integrated_loudness(bed), -20.0), -6) * .8
    else:
        bed = np.tile(oil, (int(np.ceil(n / len(oil))) + 1, 1))[:n]; bed = fade(bed, .6, .8) * .35
    at = 0 if s['cover'] else .25
    cues = ([] if s['cover'] else [('whoosh', at - .05), ('paperflick', at + .02), ('hardpop', at + .06)]) + [('sparkle', at + .6), ('pop', .95)]
    fx = np.zeros((n + SR * 3, 2), np.float32)
    for name, t in cues:
        x = S[name] * GAIN[name]; i = max(0, int(SR * t)); fx[i:i + len(x)] += x[:len(fx) - i]
    mix = bed + fx[:n]
    for _ in range(4):
        mix = limit(pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -14.0))
        if abs(meter.integrated_loudness(mix) + 14) < .3: break
    f = int(SR * .15); mix[-f:] *= np.linspace(1, 0, f)[:, None]
    sf.write(os.path.join(ROOT, 'public/audio', s['id'] + '.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
    print('%s  %s  LUFS %.1f  TP %.1f dBTP' % (s['id'], s['audio'], meter.integrated_loudness(mix), 20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max())))
