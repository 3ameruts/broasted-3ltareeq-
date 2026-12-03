# Inpaints a fixed mask in every frame (used where the camera does not move, so no frame ever shows what is under the
# text; the new title is placed over that spot anyway). Audio is dropped (the source has music).
# usage: python inpaint_mask.py in.mp4 mask.png out.mp4
import sys, subprocess, numpy as np, cv2
src, maskpng, out = sys.argv[1:4]; W, H = 1080, 1920
m = (cv2.imread(maskpng, 0) > 0).astype(np.uint8) * 255
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-an',
                        '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    enc.stdin.write(cv2.inpaint(np.frombuffer(b, np.uint8).reshape(H, W, 3), m, 7, cv2.INPAINT_TELEA).tobytes())
enc.stdin.close(); enc.wait(); print('->', out)
