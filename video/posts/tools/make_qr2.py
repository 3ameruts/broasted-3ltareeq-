"""Fancier review QR: gradient dots, leaf-shaped eyes, drumstick mascot in a round badge. Prints decode checks."""
import sys, segno, cv2, numpy as np
from PIL import Image, ImageDraw

URL = 'https://search.google.com/local/writereview?placeid=ChIJcQSpMOt1HBURzYGXJDx7c9g'
TOP, BOT, MUST, DEEP = (200, 24, 28), (120, 4, 10), (250, 182, 76), (110, 4, 8)

def build(style, M=40, Q=2):
    qr = segno.make(URL, error='h'); m = np.array([[bool(v) for v in r] for r in qr.matrix]); n = len(m)
    S = (n + 2 * Q) * M
    mask = Image.new('L', (S, S), 0); d = ImageDraw.Draw(mask)
    E = [(0, 0), (0, n - 7), (n - 7, 0)]
    ine = lambda r, c: any(a <= r < a + 7 and b <= c < b + 7 for a, b in E)
    L = int(n * style['logo']) | 1; l0 = (n - L) // 2; cx = cy = (n / 2 + Q) * M; R = (L / 2 + 0.9) * M
    inl = lambda r, c: ((c + .5 + Q) * M - cx) ** 2 + ((r + .5 + Q) * M - cy) ** 2 < (R + M * 0.3) ** 2
    k = style['dot']
    for r in range(n):
        for c in range(n):
            if m[r, c] and not ine(r, c) and not inl(r, c):
                x, y = (c + Q) * M, (r + Q) * M; p = M * (1 - k) / 2
                d.ellipse([x + p, y + p, x + M - p, y + M - p], fill=255)
    # gradient fill through the mask
    g = np.linspace(0, 1, S)[None, :] * .5 + np.linspace(0, 1, S)[:, None] * .5
    grad = np.stack([TOP[i] + (BOT[i] - TOP[i]) * g for i in range(3)], -1).astype(np.uint8)
    img = Image.new('RGB', (S, S), 'white'); img.paste(Image.fromarray(grad), (0, 0), mask)
    d2 = ImageDraw.Draw(img)
    er = style['eye']
    for i, (a, b) in enumerate(E):
        x, y = (b + Q) * M, (a + Q) * M
        # leaf: rounded on three corners, sharp on the corner facing the centre
        corners = [(True, True, True, False), (True, True, False, True), (True, False, True, True)][i]
        d2.rounded_rectangle([x, y, x + 7 * M, y + 7 * M], radius=M * er * 2, fill=BOT, corners=corners)
        d2.rounded_rectangle([x + M, y + M, x + 6 * M, y + 6 * M], radius=M * er * 1.4, fill='white', corners=corners)
        d2.rounded_rectangle([x + 2 * M, y + 2 * M, x + 5 * M, y + 5 * M], radius=M * er, fill=TOP, corners=corners)
    # round badge with the drumstick
    d2.ellipse([cx - R, cy - R, cx + R, cy + R], fill='white', outline=MUST, width=int(M * .3))
    ic = Image.open(sys.argv[2]).convert('RGBA'); h = int(R * 1.55); w = int(ic.width * h / ic.height)
    ic = ic.resize((w, h), Image.LANCZOS); img.paste(ic, (int(cx - w / 2), int(cy - h / 2)), ic)
    return img

def score(img):
    ok = 0
    for s in (1600, 1200, 1000, 800, 600, 500, 400, 320):
        a = cv2.cvtColor(np.array(img.resize((s, s), Image.LANCZOS)), cv2.COLOR_RGB2BGR)
        a = cv2.copyMakeBorder(a, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=(255, 255, 255))
        r1 = cv2.QRCodeDetector().detectAndDecode(a)[0] == URL; r2 = cv2.QRCodeDetectorAruco().detectAndDecode(a)[0] == URL
        ok += r1 + r2
    return ok

if __name__ == '__main__':
    best = None
    for logo in (0.16, 0.2):
        for dot in (0.8, 0.9, 1.0):
            for eye in (0.6, 0.9, 1.2):
                st = dict(logo=logo, dot=dot, eye=eye); sc = score(build(st)); print(st, sc, flush=True)
                key = (sc, eye, -abs(dot - 0.85), logo)
                if best is None or key > best[0]: best = (key, st)
    print('best', best)
    build(best[1]).save(sys.argv[1])
