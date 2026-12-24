"""ART: tách nền (chroma key magenta/xanh lá hoặc nền trắng), cắt sát, resize, xuất WebP cho game."""
import numpy as np, cv2, os, sys, json
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
RAW = os.path.join(ROOT, 'raw'); OUT = os.path.join(ROOT, 'assets', 'img')
os.makedirs(OUT, exist_ok=True)

# tên: (kiểu nền, kích thước cạnh dài tối đa, lật ngang?)
SPEC = {
    'h_aldric': ('magenta', 720), 'h_sylra': ('magenta', 720), 'h_morwen': ('green', 720), 'h_maren': ('magenta', 720),
    'u_infantry': ('magenta', 480), 'u_archer': ('magenta', 480), 'u_cavalry': ('magenta', 540), 'u_mage': ('green', 480),
    'e_orc': ('magenta', 480), 'e_skeleton': ('magenta', 480), 'e_wolf': ('magenta', 540), 'e_shaman': ('green', 480),
    'e_gorthak': ('magenta', 640), 'e_dragon': ('white', 860),
    'b_castle': ('magenta', 760), 'b_farm': ('magenta', 560), 'b_sawmill': ('magenta', 560), 'b_mine': ('magenta', 560),
    'b_barracks': ('white', 560), 'b_tavern': ('white', 560), 'b_warehouse': ('magenta', 560),
    'b_market': ('magenta', 560), 'b_watch': ('white', 560), 'b_forge': ('magenta', 560), 'b_gate': ('magenta', 560), 'b_hospital': ('magenta', 560),
    'm_ruin': ('magenta', 420),
    'u_infantry2': ('magenta', 480), 'u_archer2': ('magenta', 480), 'u_cavalry2': ('magenta', 540), 'u_mage2': ('magenta', 480),
    'u_infantry3': ('magenta', 480), 'u_archer3': ('magenta', 480), 'u_cavalry3': ('magenta', 540), 'u_mage3': ('magenta', 480),
    'u_infantry4': ('magenta', 480), 'u_archer4': ('magenta', 480), 'u_cavalry4': ('magenta', 540), 'u_mage4': ('green', 480),
    'b_castle1': ('magenta', 760), 'b_castle3': ('magenta', 760), 'b_castle4': ('white', 760), 'b_castle5': ('magenta', 760),
    'b_castle6': ('magenta', 760), 'b_castle7': ('green', 760), 'b_castle8': ('white', 760), 'b_castle9': ('green', 760),
    'x_treant': ('magenta', 760), 'x_frost': ('magenta', 760), 'x_golem': ('green', 760), 'x_griffin': ('magenta', 760), 'x_hydra': ('magenta', 760), 'x_scorpion': ('green', 760), 'm_lair': ('magenta', 520),
    'm_camp': ('magenta', 420), 'm_stronghold': ('magenta', 420), 'm_citadel': ('white', 420),
}

def key_alpha(rgb, kind):
    f = rgb.astype(np.float32)
    R, G, B = f[..., 0], f[..., 1], f[..., 2]
    if kind == 'magenta':
        k = np.minimum(R, B) - G          # độ "magenta"
        a = 1 - np.clip((k - 40) / (150 - 40), 0, 1)
        K = np.array([255, 0, 255], np.float32)
    elif kind == 'green':
        k = G - np.maximum(R, B)
        a = 1 - np.clip((k - 40) / (150 - 40), 0, 1)
        K = np.array([0, 255, 0], np.float32)
    else:  # white / xám nhạt: flood từ viền
        mx = f.max(2); mn = f.min(2)
        bgish = ((mn > 205) & (mx - mn < 22)).astype(np.uint8)
        n, lab = cv2.connectedComponents(bgish, connectivity=4)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        mask = np.isin(lab, list(border)).astype(np.float32)
        # vùng nền kín bên trong (giữa chân/cánh) đủ lớn, rất sáng và không màu -> cũng là nền
        n2, lab2, st, _ = cv2.connectedComponentsWithStats(((mn > 222) & (mx - mn < 14)).astype(np.uint8), connectivity=4)
        for i in range(1, n2):
            if st[i, cv2.CC_STAT_AREA] > 60: mask[lab2 == i] = 1
        # làm mềm mép
        mask = cv2.GaussianBlur(mask, (0, 0), 0.8)
        a = 1 - mask
        corner = np.median(np.concatenate([f[:4, :4].reshape(-1, 3), f[-4:, -4:].reshape(-1, 3)]), 0)
        K = corner.astype(np.float32)
    # chỉ giữ phần nền nối với viền (tránh đục lỗ vật thể)
    if kind != 'white':
        bg = (a < 0.5).astype(np.uint8)
        n, lab = cv2.connectedComponents(bg, connectivity=8)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        inner_bg = (bg == 1) & ~np.isin(lab, list(border))
        # lỗ bên trong lớn (ví dụ giữa cây cung) vẫn là nền thật -> giữ trong suốt; lỗ nhỏ -> lấp
        n2, lab2, stats, _ = cv2.connectedComponentsWithStats(inner_bg.astype(np.uint8), connectivity=8)
        for i in range(1, n2):
            if stats[i, cv2.CC_STAT_AREA] < 30:
                a[lab2 == i] = 1
    # khử tràn màu (unmix): C = (P - (1-a)K)/a
    aa = np.clip(a, 1e-3, 1)[..., None]
    C = (f - (1 - aa) * K) / aa
    C = np.clip(C, 0, 255)
    if kind == 'magenta':
        C[..., 0] = np.minimum(C[..., 0], np.maximum(C[..., 1], C[..., 0] * (a > 0.95) + C[..., 1] * (a <= 0.95)) + 0 * C[..., 0]) if False else C[..., 0]
        # despill: mép còn ánh tím -> kéo R,B về gần G
        edge = (a < 0.98)[..., None]
        sp = np.minimum(C[..., 0], C[..., 2]) - C[..., 1]
        fix = np.clip(sp, 0, None)[..., None] * np.array([0.8, 0, 0.8])
        C = np.where(edge, C - fix, C)
    if kind == 'green':
        edge = (a < 0.98)
        g = C[..., 1]; lim = np.maximum(C[..., 0], C[..., 2])
        C[..., 1] = np.where(edge & (g > lim), lim + (g - lim) * 0.2, g)
    # co mép 1px để bỏ viền
    a8 = (a * 255).astype(np.uint8)
    a8 = cv2.erode(a8, np.ones((2, 2), np.uint8))
    return np.dstack([C.astype(np.uint8), a8])

def crop(rgba, pad=6):
    ys, xs = np.where(rgba[..., 3] > 8)
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + pad), max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + pad)
    return rgba[y0:y1, x0:x1]

def fit(img, maxdim):
    h, w = img.shape[:2]; s = maxdim / max(h, w)
    if s >= 1: return img
    return cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)

def save_webp(arr, name, q=88):
    Image.fromarray(arr).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=q, method=4)

def process(name):
    kind, md = SPEC[name]
    p = os.path.join(RAW, name + '.png')
    if not os.path.exists(p): print('MISSING', name); return
    rgb = np.array(Image.open(p).convert('RGB'))
    rgba = fit(crop(key_alpha(rgb, kind)), md)
    save_webp(rgba, name)
    # bản xem nhanh trên nền tối để kiểm viền
    prev = rgba.astype(np.float32); a = prev[..., 3:] / 255
    bg = np.zeros_like(prev[..., :3]); bg[:] = (40, 46, 60)
    comp = (prev[..., :3] * a + bg * (1 - a)).astype(np.uint8)
    Image.fromarray(comp).save(f'/tmp/prev_{name}.jpg', quality=80)
    print(f'{name:14s} {kind:8s} -> {rgba.shape[1]}x{rgba.shape[0]}  {os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024} KB')

def process_nodes():
    p = os.path.join(RAW, 'm_nodes.png')
    if not os.path.exists(p): print('MISSING m_nodes'); return
    rgba = key_alpha(np.array(Image.open(p).convert('RGB')), 'magenta')
    n, lab, stats, _ = cv2.connectedComponentsWithStats((rgba[..., 3] > 40).astype(np.uint8), 8)
    big = sorted([i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 2000], key=lambda i: stats[i, cv2.CC_STAT_LEFT])
    # gộp các mảnh theo 3 vùng ngang
    W = rgba.shape[1]
    for k, nm in enumerate(['m_node_food', 'm_node_wood', 'm_node_gold']):
        x0, x1 = W * k // 3, W * (k + 1) // 3
        part = rgba[:, x0:x1].copy()
        save_webp(fit(crop(part), 200), nm)
        print(nm, 'ok')

def process_bg(name, w, q=82):
    p = os.path.join(RAW, name + '.png')
    if not os.path.exists(p): print('MISSING', name); return
    im = Image.open(p).convert('RGB')
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=q, method=4)
    print(f'{name:14s} bg -> {im.size}  {os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024} KB')

if __name__ == '__main__':
    names = sys.argv[1:] or list(SPEC)
    for n in names:
        if n in SPEC: process(n)
    if not sys.argv[1:] or 'm_nodes' in names: process_nodes()
    for b, w in [('bg_city', 2000), ('bg_world', 3000), ('bg_battle', 1800), ('bg_title', 1920)]:
        if not sys.argv[1:] or b in names: process_bg(b, w)
