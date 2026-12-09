"""Branded QR for the Google review link: red rounded dots, custom eyes, logo in the middle. Checks that it decodes."""
import sys, segno, cv2, numpy as np
from PIL import Image, ImageDraw

URL = 'https://search.google.com/local/writereview?placeid=ChIJcQSpMOt1HBURzYGXJDx7c9g'
RED, MUST, DEEP = (174, 7, 14), (250, 182, 76), (110, 4, 8)
out = sys.argv[1]
qr = segno.make(URL, error='h', micro=False)
m = np.array([[bool(v) for v in row] for row in qr.matrix])
n = m.shape[0]; M = 40; Q = 2  # module px, quiet zone modules
S = (n + 2 * Q) * M
img = Image.new('RGBA', (S, S), (255, 255, 255, 255)); d = ImageDraw.Draw(img)
eyes = [(0, 0), (0, n - 7), (n - 7, 0)]
in_eye = lambda r, c: any(r0 <= r < r0 + 7 and c0 <= c < c0 + 7 for r0, c0 in eyes)
# logo hole in the middle (about 22% of the side)
L = int(n * 0.18) | 1; l0 = (n - L) // 2
in_logo = lambda r, c: l0 - 1 <= r <= l0 + L and l0 - 1 <= c <= l0 + L
for r in range(n):
    for c in range(n):
        if m[r, c] and not in_eye(r, c) and not in_logo(r, c):
            x, y = (c + Q) * M, (r + Q) * M; d.rounded_rectangle([x, y, x + M, y + M], radius=M * 0.5, fill=RED)
for r0, c0 in eyes:
    x, y = (c0 + Q) * M, (r0 + Q) * M
    d.rounded_rectangle([x, y, x + 7 * M, y + 7 * M], radius=M * 1.0, fill=RED)
    d.rounded_rectangle([x + M, y + M, x + 6 * M, y + 6 * M], radius=M * 0.75, fill='white')
    d.rounded_rectangle([x + 2 * M, y + 2 * M, x + 5 * M, y + 5 * M], radius=M * 0.5, fill=DEEP)
# logo plate
x0 = (l0 + Q) * M; w = L * M
d.rounded_rectangle([x0 - M * 0.9, x0 - M * 0.9, x0 + w + M * 0.9, x0 + w + M * 0.9], radius=M * 1.4, fill='white', outline=MUST, width=int(M * 0.22))
logo = Image.open(sys.argv[2]).convert('RGBA'); lw = int(w * 0.92); lh = int(logo.height * lw / logo.width)
logo = logo.resize((lw, lh), Image.LANCZOS); img.alpha_composite(logo, (x0 + (w - lw) // 2, x0 + (w - lh) // 2))
img.convert('RGB').save(out)
# verify at a few sizes
ok = []
for size in (1600, 1200, 1000, 800, 600, 500, 400):
    a = cv2.cvtColor(np.array(img.convert('RGB').resize((size, size), Image.LANCZOS)), cv2.COLOR_RGB2BGR)
    a = cv2.copyMakeBorder(a, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    ok.append((size, cv2.QRCodeDetector().detectAndDecode(a)[0] == URL, cv2.QRCodeDetectorAruco().detectAndDecode(a)[0] == URL))
print('modules', n, 'decode', ok)
