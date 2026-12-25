"""ART v5: ghép 8 vùng đất mới (raw/v5/*, làm nét bằng ESRGAN nếu có *_x4.png) quanh bản đồ cũ 6600×3900 → 9900×7800.
Mỗi vùng 3300×1950, đường biên uốn theo nhiễu nên không thấy mép vuông. Xuất ô 1650×1300 (w_rc.webp), ảnh toàn cảnh w_all.webp
và danh sách chỗ trống (không nước, không vách đá) → data/land_spots.json để đặt trại, mỏ, quái.  python3 tools/make_lands.py [nháp]"""
import cv2, numpy as np, os, sys, json
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, H, CW, CH, M = 9900, 7800, 3300, 1950, 290
CELLS = {'tundra': (2, 0), 'crystal': (2, 1), 'jungle': (0, 2), 'desert': (1, 2), 'swamp': (2, 2), 'coast': (0, 3), 'autumn': (1, 3), 'sky': (2, 3)}
FLIP = {'coast', 'desert'}; rng = np.random.default_rng(11)
def load(n):
    f = f'{R}/raw/v5/{n}_x4.png'; im = cv2.imread(f if os.path.exists(f) else f'{R}/raw/v5/{n}.png'); src = 'x4' if os.path.exists(f) else 'lanczos'
    if n in FLIP: im = im[:, ::-1]
    tw, th = CW + 2 * M, CH + 2 * M; k = max(tw / im.shape[1], th / im.shape[0]); im = cv2.resize(im, (int(np.ceil(im.shape[1] * k)), int(np.ceil(im.shape[0] * k))), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LANCZOS4)
    x, y = (im.shape[1] - tw) // 2, (im.shape[0] - th) // 2; im = im[y:y + th, x:x + tw].copy(); g = cv2.GaussianBlur(im, (0, 0), 1.2); im = cv2.addWeighted(im, 1.35 if src == 'x4' else 1.6, g, -.35 if src == 'x4' else -.6, 0)
    if n == 'swamp': im = cv2.convertScaleAbs(im, alpha=1.16, beta=8)
    print(n, src, round(k, 2), flush=True); return im
def noise(w, h, s):
    return cv2.resize(rng.random((h // s + 3, w // s + 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * 2 - 1
def main():
    C = np.zeros((H, W, 3), np.uint8); L = {n: load(n) for n in CELLS}; old = cv2.imread(f'{R}/raw/hd_worldmap.png'); C[:3900, :6600] = old
    for n, (c, r) in CELLS.items():
        x0, y0 = c * CW - M, r * CH - M; a, b = max(0, x0), max(0, y0); x1, y1 = min(W, c * CW + CW + M), min(H, r * CH + CH + M); xx, yy = (max(a, 6600) if r * CH < 3900 else a), (max(b, 3900) if c * CW < 6600 else b); C[yy:y1, xx:x1] = L[n][yy - y0:y1 - y0, xx - x0:x1 - x0]
    for n, (c, r) in CELLS.items(): C[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW] = L[n][M:M + CH, M:M + CW]
    C[:3900, :6600] = old
    q = 4; nz = (noise(W // q, H // q, 90) * .62 + noise(W // q, H // q, 34) * .30 + noise(W // q, H // q, 7) * .16) * 125; X, Y = np.meshgrid(np.arange(W // q, dtype=np.float32) * q, np.arange(H // q, dtype=np.float32) * q)
    for n, (c, r) in CELLS.items():
        rd = np.minimum(np.minimum(X - c * CW if c else X + 9e3, (c + 1) * CW - X if c < 2 else X + 9e3), np.minimum(Y - r * CH if r else Y + 9e3, (r + 1) * CH - Y if r < 3 else Y + 9e3)); nn = nz * (1 if (c + r) % 2 else -1); d = np.minimum(rd + 140 + nn, rd + M - 55 + nn * .25)   # luôn lấn sang láng giềng 15–265px để không lộ mép thẳng
        al = np.clip((d + 15) / 30, 0, 1).astype(np.float32); al = al * al * (3 - 2 * al); sh = np.exp(-((d + 16) / 34.) ** 2) * .34 * (d < 14)
        x0, y0 = c * CW - M, r * CH - M; a, b, x1, y1 = max(0, x0), max(0, y0), min(W, x0 + CW + 2 * M), min(H, y0 + CH + 2 * M)
        A = cv2.resize(al[b // q:-(-y1 // q), a // q:-(-x1 // q)], (x1 - a, y1 - b), interpolation=cv2.INTER_LINEAR)[..., None]; S = cv2.resize(sh[b // q:-(-y1 // q), a // q:-(-x1 // q)].astype(np.float32), (x1 - a, y1 - b), interpolation=cv2.INTER_LINEAR)[..., None]
        for t in range(b, y1, 400):   # theo dải để đỡ tốn RAM
            e = min(y1, t + 400); s = slice(t - b, e - b); reg = C[t:e, a:x1].astype(np.float32); C[t:e, a:x1] = np.clip((reg * (1 - A[s]) + L[n][t - y0:e - y0, a - x0:x1 - x0] * A[s]) * (1 - S[s]), 0, 255).astype(np.uint8)
    for r in range(6):
        for c in range(6):
            if r < 3 and c < 4 and not (r == 2 or c == 3): continue
            cv2.imwrite(f'{R}/assets/img/w_{r}{c}.webp', C[r * 1300:(r + 1) * 1300, c * 1650:(c + 1) * 1650], [cv2.IMWRITE_WEBP_QUALITY, 80])
    cv2.imwrite(f'{R}/assets/img/w_all.webp', cv2.resize(C, (1320, 1040), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 74])
    # chỗ trống
    s = cv2.resize(C, (W // 10, H // 10), interpolation=cv2.INTER_AREA); hsv = cv2.cvtColor(s, cv2.COLOR_BGR2HSV); g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY).astype(np.float32); e = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)); out = {}
    dbg = s.copy()
    for n, (c, r) in CELLS.items():
        hh, ss = hsv[..., 0], hsv[..., 1]; water = ((hh > 80) & (hh < 125) & (ss > (105 if n in ('tundra', 'crystal', 'sky') else 90))).astype(np.float32); water = cv2.dilate(water, np.ones((5, 5), np.uint8)); cost = cv2.boxFilter(e, -1, (19, 13)) + 400 * cv2.boxFilter(water, -1, (23, 17)); x0, y0 = c * 330, r * 195; sub = cost[y0 + 24:y0 + 195 - 18, x0 + 24:x0 + 330 - 24].copy(); pts = []
        while len(pts) < 40:
            y, x = np.unravel_index(np.argmin(sub), sub.shape); v = sub[y, x]
            if v > 1e8 or v > np.percentile(cost[y0:y0 + 195, x0:x0 + 330], 62): break
            pts.append([int((x + x0 + 24) * 10), int((y + y0 + 24) * 10)]); cv2.ellipse(sub, (int(x), int(y)), (25, 19), 0, 0, 360, 1e9, -1)
        out[n] = pts; print(n, len(pts)); [cv2.circle(dbg, (p[0] // 10, p[1] // 10), 5, (0, 0, 255), 1) for p in pts]
    json.dump(out, open(f'{R}/data/land_spots.json', 'w')); cv2.imwrite('/tmp/lands.jpg', dbg, [1, 88]); cv2.imwrite('/tmp/seam.jpg', C[3400:4400, 2300:4100], [1, 88])
if __name__ == '__main__': main()
