"""ART: cắt tấm icon (lưới cột×hàng, nền magenta) thành từng icon WebP.
python3 tools/slice_icons.py <ảnh tấm> <cột> <hàng> tên1,tên2,...  [cạnh_px]"""
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from process_art import key_alpha, crop, save_webp
src, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
side = int(sys.argv[5]) if len(sys.argv) > 5 else 160
im = cv2.imread(src)
for _ in range(2):  # phóng to 2 bước (ảnh nguồn là thumbnail)
    im = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); im = cv2.bilateralFilter(im, 5, 30, 5)
    bl = cv2.GaussianBlur(im, (0, 0), 1.2); im = cv2.addWeighted(im, 1.5, bl, -0.5, 0)
rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
H, W = rgb.shape[:2]; ch, cw = H / rows, W / cols
for k, n in enumerate(names):
    r, c = divmod(k, cols)
    cell = rgb[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)]
    rgba = key_alpha(cell, 'magenta')
    a = crop(rgba)
    h, w = a.shape[:2]; s = side / max(h, w)
    a = cv2.resize(a, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_AREA)
    save_webp(a, n); print(n, a.shape)
