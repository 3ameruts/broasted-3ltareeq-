# Sound for the five kitchen clips — no music, no instruments, no tonal effects (the launch video's checked palette):
# the clip's own kitchen sound as a natural bed, plus playful foley on every visual: plates slap on (paper + pop),
# emoji pop, the mascot hops (jump) and talks (bubbles). Master: -14 LUFS, transparent peak limiter (true peak ≤ -1.5 dBTP).
# usage: /root/.studio/bin/python tools/mix_clips.py   → public/audio/<id>.wav
import os, re, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.ndimage import maximum_filter1d
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); SR = 48000
SFX_DIR = os.path.join(ROOT, '../online-order-launch/audio')
def load(p):
    r = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).copy()
def trim(x, db=-40): a = np.abs(x).max(1); i = int(np.argmax(a > a.max() * 10 ** (db / 20))); return x[max(0, i - int(SR * .003)):]
def fade(x, a=.004, r=.05):
    x = x.copy(); n = len(x); ka, kr = min(n, int(SR * a)), min(n, int(SR * r)); x[:ka] *= np.linspace(0, 1, ka)[:, None]; x[n - kr:] *= np.linspace(1, 0, kr)[:, None]; return x
def rms(x, t=-18): return x * (10 ** (t / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
SRC = {l.split('\t')[0]: l.rstrip('\n').split('\t') for l in open(os.path.join(SFX_DIR, 'sfx_sources.tsv'), encoding='utf8') if l.strip() and not l.startswith('#')}
S = {n: fade(rms(trim(load(os.path.join(SFX_DIR, 'mixkit', f'{SRC[n][1]}.{SRC[n][3]}')))), .002, .03) for n in ['whoosh', 'pop', 'hardpop', 'longpop', 'sillypop', 'bubbles', 'jump', 'paperflick', 'sparkle', 'laugh']}
GAIN = dict(whoosh=.35, pop=.45, hardpop=.45, longpop=.42, sillypop=.42, bubbles=.4, jump=.25, paperflick=.5, sparkle=.25, laugh=.35)

# the clip list, read from src/clips.ts (one source of truth)
ts = open(os.path.join(ROOT, 'src/clips.ts'), encoding='utf8').read()
clips = []
for m in re.finditer(r"\{ id: '(\w+)', src: '([^']+)', seconds: ([\d.]+)(.*?)(?=\n  \{ id:|\n\];)", ts, re.S):
    body = m.group(4)
    clips.append(dict(id=m.group(1), src=m.group(2), seconds=float(m.group(3)),
                      plates=[float(x) for x in re.findall(r"text: '[^']+', at: ([\d.]+)", body)],
                      emoji=[float(x) for x in re.findall(r"e: '[^']+', at: ([\d.]+)", body)],
                      mascot=[float(x) for x in re.findall(r"mascot: \{ at: ([\d.]+)", body)]))
os.makedirs(os.path.join(ROOT, 'public/audio'), exist_ok=True); meter = pyln.Meter(SR)
def limit(x, ceil_db=-3.0):
    ceil = 10 ** (ceil_db / 20); pk = maximum_filter1d(np.abs(x).max(1), size=int(SR * .004)) * 1.06
    need = np.minimum(1.0, ceil / (pk + 1e-9)); g = np.empty_like(need); cur = 1.0; rel = np.exp(-1 / (SR * .08))
    for i in range(len(need)): cur = need[i] if need[i] < cur else need[i] + (cur - need[i]) * rel; g[i] = cur
    return x * g[:, None]
for c in clips:
    n = int(SR * c['seconds'])
    bed = load(os.path.join(ROOT, 'public', c['src']))[:n]; bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))
    bed = limit(pyln.normalize.loudness(bed, meter.integrated_loudness(bed), -20.0), -6)  # the kitchen, tamed (the phone clipped it)
    cues = [('whoosh', max(0, c['plates'][0] - .05))]
    for a in c['plates']: cues += [('paperflick', a + .02), ('longpop' if a else 'hardpop', a + .05), ('sparkle', a + .12)]
    for a in c['emoji']: cues += [('sillypop', a)]
    for a in c['mascot']: cues += [('jump', a + .5), ('jump', a + 1.05)] + ([('bubbles', a + .3)] if c['id'] != 'Clip3282' else [])
    if c['id'] == 'Clip3282': cues += [('laugh', c['mascot'][0] + .6)]
    fx = np.zeros((n + SR * 3, 2), np.float32)
    for name, at in cues:
        x = S[name] * GAIN[name]; i = int(SR * at); fx[i:i + len(x)] += x[:len(fx) - i]
    mix = bed * .8 + fx[:n]
    for _ in range(4):
        mix = limit(pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -14.0))
        if abs(meter.integrated_loudness(mix) + 14) < .3: break
    f = int(SR * .12); mix[-f:] *= np.linspace(1, 0, f)[:, None]
    out = os.path.join(ROOT, 'public/audio', c['id'] + '.wav'); sf.write(out, mix.astype(np.float32), SR, subtype='PCM_24')
    print('%s  %.2fs  cues %d  LUFS %.1f  TP %.1f dBTP' % (c['id'], c['seconds'], len(cues), meter.integrated_loudness(mix), 20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max())))
