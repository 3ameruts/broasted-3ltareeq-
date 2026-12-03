# Removes text that a phone editor burned into a clip: the text stays still while the food moves under it, so pixels that
# barely change over the whole clip (inside the text band) are the overlay. They are masked, grown a little, and inpainted
# frame by frame. Output: an H.264 master (high quality) without the old text, plus a mask preview.
# usage: python detext.py in.MOV out.mp4 mask.png [y0 y1]
import sys, subprocess, numpy as np, cv2
src, out, maskpng = sys.argv[1:4]; y0, y1 = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (500, 1500)
W, H = 1080, 1920
def frames():
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
# pass 1: per-pixel temporal statistics (gray) inside the band
n = 0; s = None; s2 = None
for f in frames():
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
    s = g if s is None else s + g; s2 = g * g if s2 is None else s2 + g * g; n += 1
mean = s / n; std = np.sqrt(np.maximum(s2 / n - mean ** 2, 0))
static = (std < 9).astype(np.uint8); static[:y0] = 0; static[y1:] = 0
# keep only text-like blobs (thin strokes with edges), drop large static areas
edges = cv2.Canny(mean.astype(np.uint8), 40, 120); near_edge = cv2.dilate(edges, np.ones((7, 7), np.uint8)) > 0
cand = static & near_edge.astype(np.uint8)
num, lab, st, _ = cv2.connectedComponentsWithStats(cand, 8)
mask = np.zeros_like(cand)
for i in range(1, num):
    x, y, w, h, a = st[i]
    if 20 <= a <= 60000 and w < 900 and h < 400: mask[lab == i] = 1
# thick letters and emoji: inside the text's bounding box, every static pixel belongs to the overlay (the food moves);
# close the gaps and fill the holes so whole glyphs are covered
ys, xs = np.where(mask > 0)
if len(xs):
    bx0, by0, bx1, by1 = max(0, xs.min() - 25), max(0, ys.min() - 25), min(W, xs.max() + 25), min(H, ys.max() + 25)
    box = np.zeros_like(mask); box[by0:by1, bx0:bx1] = 1
    mask = mask | ((std < 12).astype(np.uint8) & box)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    ff = mask.copy() * 255; h_, w_ = ff.shape; fm = np.zeros((h_ + 2, w_ + 2), np.uint8); cv2.floodFill(ff, fm, (0, 0), 128)
    mask = ((ff != 128)).astype(np.uint8)
mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
cv2.imwrite(maskpng, mask * 255)
ys, xs = np.where(mask > 0); print('mask px', int(mask.sum()), 'bbox', (xs.min(), ys.min(), xs.max(), ys.max()) if len(xs) else None, 'frames', n)
# pass 2: inpaint every frame and encode
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', src, '-map', '0:v', '-map', '1:a?',
                        '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], stdin=subprocess.PIPE)
m8 = (mask * 255).astype(np.uint8)
for f in frames(): enc.stdin.write(cv2.inpaint(f, m8, 6, cv2.INPAINT_TELEA).tobytes())
enc.stdin.close(); enc.wait(); print('->', out)
