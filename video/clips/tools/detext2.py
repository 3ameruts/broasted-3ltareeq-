# Better text removal for clips where the camera moves: for every frame, the frames around it are aligned to it with a
# homography (ORB features outside the text), and the pixels hidden by the text are taken from neighbours where that spot
# is visible (median of the candidates). Only what no neighbour ever saw falls back to OpenCV inpainting.
# usage: python detext2.py in.mov out.mp4 mask.png  (mask.png from detext.py)
import sys, subprocess, numpy as np, cv2
src, out, maskpng = sys.argv[1:4]
W, H = 1080, 1920
mask = (cv2.imread(maskpng, 0) > 0).astype(np.uint8)
p = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
F = np.frombuffer(p, np.uint8).reshape(-1, H, W, 3); N = len(F)
small = lambda f: cv2.cvtColor(cv2.resize(f, (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
orb = cv2.ORB_create(3000); m2 = cv2.resize(mask, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST)
feat_mask = (1 - cv2.dilate(m2, np.ones((25, 25), np.uint8))) * 255
kp = [orb.detectAndCompute(small(f), feat_mask) for f in F]
bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
def H_to(i, j):  # homography mapping frame j onto frame i (full resolution)
    (ki, di), (kj, dj) = kp[i], kp[j]
    if di is None or dj is None: return None
    m = bf.match(dj, di)
    if len(m) < 40: return None
    a = np.float32([kj[x.queryIdx].pt for x in m]) * 2; b = np.float32([ki[x.trainIdx].pt for x in m]) * 2
    Hm, inl = cv2.findHomography(a, b, cv2.RANSAC, 3.0)
    return Hm if Hm is not None and inl.sum() > 30 else None
ys, xs = np.where(mask > 0); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
OFF = [-45, -30, -20, -12, -6, 6, 12, 20, 30, 45]
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', src, '-map', '0:v', '-map', '1:a?',
                        '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], stdin=subprocess.PIPE)
filled_share = []
for i in range(N):
    f = F[i].copy(); cands = []
    for d in OFF:
        j = i + d
        if not 0 <= j < N: continue
        Hm = H_to(i, j)
        if Hm is None: continue
        w = cv2.warpPerspective(F[j], Hm, (W, H), flags=cv2.INTER_LINEAR)
        vis = cv2.warpPerspective(1 - mask, Hm, (W, H), flags=cv2.INTER_NEAREST)  # where frame j saw the real scene
        cands.append((w[y0:y1, x0:x1], vis[y0:y1, x0:x1]))
    region = mask[y0:y1, x0:x1].astype(bool); out_r = f[y0:y1, x0:x1].copy(); hole = region.copy()
    if cands:
        stack = np.stack([c[0] for c in cands]).astype(np.float32); valid = np.stack([c[1] for c in cands]).astype(bool)
        stack[~valid] = np.nan; med = np.nanmedian(stack, axis=0); ok = region & ~np.isnan(med).any(-1)
        # only trust pixels the neighbours agree on (moving food can make them disagree → ghosts); the rest is inpainted
        spread = np.nanstd(stack, axis=0).mean(-1); cnt = valid.sum(0)
        ok &= (np.nan_to_num(spread, nan=999) < float(__import__('os').environ.get('AGREE', 999))) & (cnt >= 2)
        out_r[ok] = med[ok].astype(np.uint8); hole = region & ~ok
    filled_share.append(1 - hole.sum() / max(1, region.sum()))
    f[y0:y1, x0:x1] = out_r
    if hole.any():
        hm = np.zeros((H, W), np.uint8); hm[y0:y1, x0:x1] = hole.astype(np.uint8) * 255
        f = cv2.inpaint(f, cv2.dilate(hm, np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
    # soften the seam of the filled patch
    edge = cv2.dilate(mask, np.ones((9, 9), np.uint8)) - cv2.erode(mask, np.ones((9, 9), np.uint8))
    bl = cv2.GaussianBlur(f, (7, 7), 0); f[edge > 0] = bl[edge > 0]
    enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait()
print('->', out, '| hidden pixels recovered from real frames: %.0f%% (median over frames)' % (100 * np.median(filled_share)))
