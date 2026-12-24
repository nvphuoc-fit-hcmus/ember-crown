"""ART: dựng lại cỏ + rừng vùng xanh của bản đồ thế giới bằng vật liệu nét (cỏ từ hd_city, cây rời từ m_nodes gốc).
Bố cục (sông, núi, vùng rừng) giữ theo tranh gốc. python3 tools/plant_world.py → raw/hd_green.png (4600×2700)"""
import cv2, numpy as np, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../raw'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import process_art as P
rng = np.random.default_rng(7)
def sprites():
    im = cv2.imread(R + '/cap_nodes.png'); rgba = P.key_alpha(im[..., ::-1].copy(), 'magenta'); bgra = rgba[..., [2, 1, 0, 3]]
    def cut(poly, name):
        m = np.zeros(bgra.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
        # răng cưa kiểu tán lá ở mép cắt
        n = cv2.resize(rng.random((bgra.shape[0] // 5, bgra.shape[1] // 5)).astype(np.float32), (bgra.shape[1], bgra.shape[0]), interpolation=cv2.INTER_CUBIC)
        d = cv2.distanceTransform(m, cv2.DIST_L2, 5); a = np.clip((d - n * 9) / 2.5, 0, 1); s = bgra.copy(); s[..., 3] = (s[..., 3] * a).astype(np.uint8)
        n_, lb, stt, _ = cv2.connectedComponentsWithStats((s[..., 3] > 60).astype(np.uint8), connectivity=8); big = 1 + int(np.argmax(stt[1:, 4])); s[..., 3][lb != big] = 0; ys, xs = np.where(lb == big); return s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    o = lambda pts: [(x + 480, y + 20) for x, y in pts]
    return {'pine': cut(o([(143, 28), (175, 95), (205, 175), (222, 250), (240, 330), (205, 335), (165, 325), (120, 345), (75, 375), (55, 350), (70, 260), (66, 190), (90, 120)]), 'pine'),
            'pine2': cut(o([(41, 178), (66, 235), (72, 300), (62, 370), (58, 400), (30, 425), (30, 470), (-28, 470), (-25, 380), (-12, 300), (0, 250)]), 'pine2'),
            'pine3': cut(o([(266, 96), (302, 150), (300, 185), (262, 200), (232, 215), (214, 240), (212, 190), (222, 140)]), 'pine3'),
            'oak': cut(o([(150, 312), (200, 322), (240, 372), (264, 420), (268, 462), (250, 500), (205, 505), (196, 560), (200, 600), (118, 606), (138, 556), (128, 500), (60, 512), (26, 470), (34, 420), (66, 385), (100, 335)]), 'oak'),
            'oak2': cut(o([(370, 145), (430, 172), (440, 225), (500, 235), (512, 290), (530, 350), (520, 405), (480, 440), (425, 415), (400, 425), (385, 470), (392, 505), (285, 498), (308, 450), (290, 400), (262, 372), (246, 330), (226, 290), (232, 225), (300, 175)]), 'oak2')}
def main():
    W, H = 4600, 2700; w = cv2.resize(cv2.imread(R + '/hd_world.png'), (W, H), interpolation=cv2.INTER_AREA)
    s = cv2.resize(w, (W // 4, H // 4), interpolation=cv2.INTER_AREA); hsv = cv2.cvtColor(cv2.GaussianBlur(s, (0, 0), 3), cv2.COLOR_BGR2HSV).astype(np.float32); h, sa, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    green = ((h > 26) & (h < 78) & (sa > 70)).astype(np.uint8); green = cv2.morphologyEx(green, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); green = cv2.morphologyEx(green, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(green, connectivity=4); green = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 900]).astype(np.uint8); n, lab, st, ce = cv2.connectedComponentsWithStats(1 - green, connectivity=4)
    for i in range(1, n):
        if st[i, 4] < 1500 or (st[i, 4] < 6000 and ce[i][1] > 600 and 180 < ce[i][0] < 230): green[lab == i] = 1          # đốm vụn, mây cụt
    green = green.astype(np.float32)
    green[:, 700:] *= np.clip(1 - np.arange(green.shape[1] - 700) / 190, 0, 1)[None]          # phía đông giữ tranh gốc (đất tro)
    A = cv2.resize(cv2.GaussianBlur(green, (0, 0), 3), (W, H), interpolation=cv2.INTER_CUBIC); A = np.clip((A - 0.3) / 0.5, 0, 1)
    # cỏ: chắp mảng ngẫu nhiên từ đồng cỏ hd_city (vùng không có đường/cây)
    c = cv2.imread(R + '/hd_city.png'); k = c.shape[1] / 1560; sm = cv2.resize(c, (1560, 1038), interpolation=cv2.INTER_AREA); sh_ = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV); bad = ((sh_[..., 2] < 118) | (sh_[..., 0] < 31) | (sh_[..., 1] < 110)).astype(np.float32); bad = cv2.dilate(bad, np.ones((3, 3), np.uint8)); pw, ph = 118, 66; f_ = cv2.boxFilter(bad, -1, (pw, ph), anchor=(0, 0)); f_ = f_[190:760, 60:1400]
    ys, xs = np.where(f_ <= max(.012, np.percentile(f_, .8))); spots = [(int(x) + 60, int(y) + 190, pw, ph) for y, x in zip(ys, xs)]; print('mảng cỏ sạch:', len(spots))
    G = np.zeros((H, W, 3), np.float32); Z = np.zeros((H, W), np.float32) + 1e-4
    for y in range(-120, H, 105):
        for x in range(-200, W, 190):
            a, b, pw, ph = spots[rng.integers(len(spots))]; p = c[int(b * k):int((b + ph) * k), int(a * k):int((a + pw) * k)]; tw, th = 400, 220; q = min(1.0, (p.shape[1] - 2) / tw, (p.shape[0] - 2) / th); cw, ch = int(tw * q), int(th * q)
            ox, oy = rng.integers(0, p.shape[1] - cw + 1), rng.integers(0, p.shape[0] - ch + 1); p = cv2.resize(p[oy:oy + ch, ox:ox + cw], (tw, th), interpolation=cv2.INTER_AREA if q >= 1 else cv2.INTER_CUBIC); p = p[:, ::-1] if rng.random() < .5 else p
            mask = np.outer(np.hanning(th), np.hanning(tw)).astype(np.float32) ** 1.6; X, Y = x + int(rng.integers(-40, 40)), y + int(rng.integers(-25, 25)); x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + tw), min(H, Y + th)
            if x1 <= x0 or y1 <= y0: continue
            m = mask[y0 - Y:y1 - Y, x0 - X:x1 - X]; G[y0:y1, x0:x1] += p[y0 - Y:y1 - Y, x0 - X:x1 - X] * m[..., None]; Z[y0:y1, x0:x1] += m
    G /= Z[..., None]; lum = cv2.resize(cv2.GaussianBlur(s, (0, 0), 14), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32); gl = cv2.resize(cv2.GaussianBlur(cv2.resize(G, (W // 8, H // 8)), (0, 0), 14), (W, H), interpolation=cv2.INTER_CUBIC)
    ratio = np.clip(lum.mean(2) / lum.mean(), .6, 1.3) ** .16; G = np.clip(G * (0.96 * ratio)[..., None], 0, 255); G = G * .92 + np.clip(G * (lum / np.maximum(gl, 1)), 0, 255) * .08
    out = (w * (1 - A[..., None]) + G * A[..., None]).astype(np.uint8)
    # rừng: nơi tranh gốc xanh đậm
    dark = ((v < 98) & (h > 28) & (h < 92) & (sa > 55)).astype(np.uint8); dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); dens = cv2.GaussianBlur(dark.astype(np.float32), (0, 0), 3) * (cv2.GaussianBlur(green, (0, 0), 2) > .5)
    dens[:, 740:] *= np.clip(1 - np.arange(dens.shape[1] - 740) / 130, 0, 1)[None]
    # tỉa: rừng thành từng mảng, chừa chỗ cho thành, thành trì, di tích, hang ổ và đường nối giữa chúng
    noise = cv2.resize(rng.random((H // 330 + 2, W // 330 + 2)).astype(np.float32), (dens.shape[1], dens.shape[0]), interpolation=cv2.INTER_CUBIC); dens *= np.clip((noise - .44) * 9, 0, 1)
    import json; D = json.load(open(R + '/../data/gamedata.json')); clear = np.ones(dens.shape, np.float32); hm = D['world']['home']
    pts = [(hm, 340)] + [(h['pos'], 210) for h in D['strongholds']] + [(q['pos'], 130) for q in D['ruins']] + [(l[1], 210) for l in D['hunt']['lair']['spots']]
    for (x, y), rad in pts: cv2.ellipse(clear, (int(x / 4), int(y / 4)), (rad // 4, int(rad * .72) // 4), 0, 0, 360, 0, -1)
    way = [hm] + [h['pos'] for h in D['strongholds']]
    for i in range(len(way) - 1):
        (x0, y0), (x1, y1) = way[i], way[i + 1]; cx, cy = (x0 + x1) / 2 + (120 if i % 2 else -120), (y0 + y1) / 2 + (-90 if i % 2 else 90); q = np.linspace(0, 1, 60)[:, None]; b = (1 - q) ** 2 * np.array([x0, y0 + 30]) + 2 * q * (1 - q) * np.array([cx, cy]) + q ** 2 * np.array([x1, y1 + 30]); cv2.polylines(clear, [(b / 4).astype(np.int32)], False, 0, 34)
    dens[2330 // 4:] = 0   # dải hoà với vùng nam: không trồng cây để khỏi mờ nửa chừng
    dens *= cv2.GaussianBlur(clear, (0, 0), 3)
    S = sprites(); names = ['pine', 'pine2', 'pine3', 'oak', 'oak2']; base = {'pine': 118, 'pine2': 104, 'pine3': 82, 'oak': 86, 'oak2': 96}; bank = []
    for nm in names:
        for q in (.78, .9, 1.0, 1.12):
            for f in (0, 1):
                sp = S[nm][:, ::-1] if f else S[nm]; hh = int(base[nm] * q); pm = sp.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255; t = cv2.resize(pm, (max(2, int(sp.shape[1] * hh / sp.shape[0])), hh), interpolation=cv2.INTER_AREA); t[..., :3] /= np.maximum(t[..., 3:] / 255, 1e-3); t[..., :3] *= (.8 + .28 * rng.random()) * (.9 if nm.startswith('oak') else 1.06); g_ = t[..., :3].mean(2, keepdims=True); t[..., :3] = t[..., :3] * .84 + g_ * .16 if nm.startswith('oak') else t[..., :3]; bank.append((nm, np.clip(t, 0, 255)))
    blob = cv2.resize(rng.random((H // 260 + 2, W // 260 + 2)).astype(np.float32), (W // 4, H // 4), interpolation=cv2.INTER_CUBIC); T = []
    for y in range(20, H, 24):
        for x in range(0, W, 44):
            X, Y = x + rng.integers(-19, 20), y + rng.integers(-10, 11); 
            if not (0 <= X < W and 0 <= Y < H): continue
            d = dens[Y // 4, X // 4] if Y // 4 < dens.shape[0] and X // 4 < dens.shape[1] else 0
            if A[Y, X] < .75: continue
            if d > .42 or (d > .22 and rng.random() < .35) or (A[Y, X] > .95 and d < .05 and rng.random() < .006): T.append((Y, X, 1 if blob[min(Y // 4, blob.shape[0] - 1), min(X // 4, blob.shape[1] - 1)] > .52 else 0))
    T.sort(); sh = np.zeros((H, W), np.float32)
    for Y, X, _ in T: cv2.ellipse(sh, (int(X) + 10, int(Y) - 3), (34, 12), 0, 0, 360, 1, -1)
    out = (out * (1 - .42 * cv2.GaussianBlur(sh, (0, 0), 7))[..., None]).astype(np.uint8)
    pi = [i for i, b in enumerate(bank) if b[0].startswith('pine')]; oi = [i for i, b in enumerate(bank) if b[0].startswith('oak')]
    for Y, X, o in T:
        pick = oi if (o and rng.random() < .85) or (not o and rng.random() < .12) else pi; t = bank[pick[rng.integers(len(pick))]][1]; hh, ww = t.shape[:2]; x0, y0 = int(X) - ww // 2, int(Y) - hh; a0, b0, a1, b1 = max(0, x0), max(0, y0), min(W, x0 + ww), min(H, y0 + hh)
        if a1 <= a0 or b1 <= b0: continue
        q = t[b0 - y0:b1 - y0, a0 - x0:a1 - x0]; a = q[..., 3:] / 255; r = out[b0:b1, a0:a1]; r[:] = (q[..., :3] * a + r * (1 - a)).astype(np.uint8)
    cv2.imwrite(R + '/hd_green.png', out, [cv2.IMWRITE_PNG_COMPRESSION, 1]); print('cây:', len(T))
    cv2.imwrite('/tmp/cap/green.jpg', cv2.resize(out, (1840, 1080), interpolation=cv2.INTER_AREA), [1, 85]); cv2.imwrite('/tmp/cap/green1.jpg', out[900:1700, 300:1700], [1, 88])
main()
