"""ART v5: cắt 8 sinh vật, 4 đại mỏ, cửa ải từ các tấm Figma (raw/v5) → assets/img. python3 tools/make_v5.py
Sinh vật chụp trên 2 nền (sáng #E5E5E5 và đen) nên tính được độ trong suốt chính xác: a = 1 - (sáng - tối)/229."""
import cv2, numpy as np, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(R, 'tools')); import process_art as P
def save(bgra, name, size, blobs=1):
    a = bgra[..., 3]; n, lb, st, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), connectivity=8); keep = [i for i in range(1, n) if st[i, 4] > (90 if blobs else 4000)]; m = np.isin(lb, keep); m = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)); bgra = bgra.copy(); bgra[..., 3] = a * m
    ys, xs = np.where(bgra[..., 3] > 24); bgra = bgra[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = bgra.shape[:2]; k = size / max(h, w)
    pm = bgra.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255; pm = cv2.resize(pm, (round(w * k), round(h * k)), interpolation=cv2.INTER_LANCZOS4 if k > 1 else cv2.INTER_AREA); al = np.clip(pm[..., 3:], 0, 255); rgb = np.where(al > 1, pm[..., :3] / np.maximum(al / 255, 1e-3), 0); rgb = np.clip(rgb, 0, 255)
    bl = cv2.GaussianBlur(rgb, (0, 0), 1.4); rgb = np.clip(rgb + (rgb - bl) * (.55 if k > 1 else .25), 0, 255); out = np.dstack([rgb, al]).astype(np.uint8); cv2.imwrite(f'{R}/assets/img/{name}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(name, out.shape, os.path.getsize(f'{R}/assets/img/{name}.webp') // 1024, 'KB')
def two(p):
    L, D = [cv2.imread(f'{R}/raw/v5/{p}_{k}.png').astype(np.float32) for k in ('light', 'dark')]
    a = 1 - np.clip((L - D).mean(2) / 229, 0, 1); a = np.clip((a - .03) / .94, 0, 1); a[405:455, 408:440] = np.where(np.abs(L - D).max(2)[405:455, 408:440] < 60, 0, a[405:455, 408:440]) if p == 'bA' else a[405:455, 408:440]
    return np.dstack([np.clip(D / np.maximum(a[..., None], .06), 0, 255), a * 255])
def main():
    A, B = two('bA'), two('bB')
    # con trỏ chuột nằm ở (418..436, 416..444) trong cả hai ảnh → xoá
    for M in (A, B): M[414:446, 416:438, 3] = 0
    for M in (A, B): M[:5, :, 3] = 0; M[-5:, :, 3] = 0; M[:, :5, 3] = 0; M[:, -5:, 3] = 0
    cut = lambda M, x0, y0, x1, y1: M[y0:y1, x0:x1]
    save(cut(A, 6, 30, 432, 402), 'x_panther', 720); save(cut(A, 440, 10, 834, 426), 'x_worm', 720); save(cut(A, 20, 412, 414, 834), 'x_toad', 720); save(cut(A, 414, 428, 834, 834), 'x_crab', 720)
    save(cut(B, 6, 10, 420, 402), 'x_mammoth', 740); save(cut(B, 480, 6, 834, 416), 'x_stag', 740); save(cut(B, 14, 420, 424, 834), 'x_fox', 740); save(cut(B, 424, 412, 834, 834), 'x_phoenix', 760)
    im = cv2.imread(f'{R}/raw/v5/mines.png')[6:-6, 6:-6]; q = P.key_alpha(im[..., ::-1].copy(), 'magenta')[..., [2, 1, 0, 3]]; h, w = q.shape[:2]
    for n, (y, x) in {'m_big_food': (0, 0), 'm_big_wood': (0, 1), 'm_big_gold': (1, 0), 'm_big_gem': (1, 1)}.items(): save(q[y * h // 2:(y + 1) * h // 2, x * w // 2:(x + 1) * w // 2].astype(np.float32), n, 460, 0)
    im = cv2.imread(f'{R}/raw/v5/pass.png')[6:-6, 6:-6]; save(P.key_alpha(im[..., ::-1].copy(), 'magenta')[..., [2, 1, 0, 3]].astype(np.float32), 'm_pass', 520, 0)
def camps():
    for p, ns in (('cA', ('jungle', 'coast', 'desert', 'autumn')), ('cB', ('tundra', 'crystal', 'swamp', 'sky'))):
        M = two(p); M[414:446, 416:438, 3] = 0; M[:5, :, 3] = M[-5:, :, 3] = 0; M[:, :5, 3] = M[:, -5:, 3] = 0
        for i, n in enumerate(ns): y, x = (0, 402) if i < 2 else (402, 839), (0, 418) if i % 2 == 0 else (424, 839); save(M[y[0]:y[1], x[0]:x[1]], 'm_camp_' + n, 400)
if __name__ == '__main__': camps() if 'trại' in sys.argv else main()
