"""ART: tổng hợp chi tiết vẽ tay cho ảnh nền chỉ có thumbnail.
Lớp màu tần số thấp = thumbnail phóng to (mượt); lớp chi tiết = hàng chục nghìn nét cọ vẽ bằng cairo,
màu lấy từ lớp nền ± biến thiên, hướng nét theo loại địa hình (cỏ dựng đứng, đất nằm ngang, đá chấm)."""
import cairocffi as cairo, numpy as np, cv2, os, sys, math
ROOT = os.path.join(os.path.dirname(__file__), '..')

def base_layer(name, W):
    im = cv2.imread(os.path.join(ROOT, 'raw', 'thumbs', name + '.jpg'))
    H = round(im.shape[0] * W / im.shape[1])
    up = cv2.resize(im, (W, H), interpolation=cv2.INTER_CUBIC)
    up = cv2.GaussianBlur(up, (0, 0), W / 700)          # khử khối JPEG
    return up, W, H

def classify(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s, v = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    grass = (h > 55) & (h < 170) & (s > 0.25)
    water = (h > 170) & (h < 250) & (s > 0.2)
    dirt = (~grass) & (~water) & (s > 0.15) & (h < 55)
    return grass, water, dirt, v

def paint(name, W, density=1.0, sky_frac=0.0, seed=1, topdown=False):
    rng = np.random.default_rng(seed)
    base, W, H = base_layer(name, W)
    grass, water, dirt, val = classify(base)
    rgb = cv2.cvtColor(base, cv2.COLOR_BGR2RGB)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    # nền
    bgra = np.zeros((H, W, 4), np.uint8); bgra[..., :3] = base; bgra[..., 3] = 255
    buf = np.ndarray((H, W, 4), np.uint8, buffer=surf.get_data()); buf[:] = bgra
    surf.mark_dirty()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    y0 = int(H * sky_frac)
    n = int(W * (H - y0) / 30 * density)
    xs = rng.integers(0, W, n); ys = rng.integers(y0, H, n)
    order = np.argsort(ys)                                 # vẽ từ xa tới gần
    for i in order:
        x, y = int(xs[i]), int(ys[i])
        r, g, b = rgb[y, x] / 255.0
        depth = 0.55 + 0.45 * (y - y0) / max(1, H - y0)  # gần thì nét to hơn
        jit = rng.normal(0, 0.06, 3)
        if topdown and not water[y, x]:
            L = 2.5 + rng.random() * 4; ang = rng.random() * math.pi; lw = 2.2 + rng.random() * 1.8
            col = np.clip(np.array([r, g, b]) * (1.0 + rng.normal(0, 0.14)) + jit * 0.6, 0, 1)
        elif grass[y, x]:
            L = (6 + rng.random() * 12) * depth; ang = -math.pi / 2 + rng.normal(0, 0.35)
            lw = 1.2 + 1.4 * depth
            light = 1.0 + rng.normal(0.05, 0.12)
            col = np.clip(np.array([r, g, b]) * light + jit, 0, 1)
        elif water[y, x]:
            L = (10 + rng.random() * 16) * depth; ang = rng.normal(0, 0.08); lw = 1.0 + depth
            col = np.clip(np.array([r, g, b]) * (1.0 + rng.normal(0.08, 0.1)) + jit * 0.5, 0, 1)
        elif dirt[y, x]:
            L = (5 + rng.random() * 9) * depth; ang = rng.normal(0, 0.5); lw = 1.5 + 1.5 * depth
            col = np.clip(np.array([r, g, b]) * (1.0 + rng.normal(0, 0.1)) + jit, 0, 1)
        else:
            L = (3 + rng.random() * 6) * depth; ang = rng.random() * math.pi; lw = 1.2 + 1.2 * depth
            col = np.clip(np.array([r, g, b]) * (1.0 + rng.normal(0, 0.1)) + jit * 0.7, 0, 1)
        ctx.set_source_rgba(col[0], col[1], col[2], 0.55 + 0.3 * rng.random())
        ctx.set_line_width(lw)
        dx, dy = math.cos(ang) * L / 2, math.sin(ang) * L / 2
        ctx.move_to(x - dx, y - dy); ctx.line_to(x + dx, y + dy); ctx.stroke()
    # hoa nhỏ và sỏi trên cỏ
    for _ in range(0 if topdown else int(W * H / 4000 * density)):
        x, y = int(rng.integers(0, W)), int(rng.integers(y0, H))
        if not grass[y, x]: continue
        c = [(1, .92, .55), (1, .75, .8), (1, 1, 1), (.85, .8, 1)][rng.integers(0, 4)]
        ctx.set_source_rgba(*c, 0.8); ctx.arc(x, y, 1.2 + rng.random() * 1.6, 0, 2 * math.pi); ctx.fill()
    surf.flush()
    out = np.ndarray((H, W, 4), np.uint8, buffer=surf.get_data())[..., :3].copy()
    # làm nét nhẹ + giữ tông gốc
    bl = cv2.GaussianBlur(out, (0, 0), 1.0); out = cv2.addWeighted(out, 1.25, bl, -0.25, 0)
    cv2.imwrite(os.path.join(ROOT, 'raw', name + '.png'), out)
    print(name, out.shape, n, 'nét')

if __name__ == '__main__':
    which = sys.argv[1:] or ['bg_city', 'bg_battle', 'bg_world', 'bg_title']
    cfg = {'bg_city2': (3400, 1.7, 0.0), 'bg_city': (2000, 1.7, 0.0), 'bg_battle': (1800, 1.4, 0.36), 'bg_world': (3000, 2.2, 0.0), 'bg_title': (1920, 1.6, 0.0)}
    for k in which:
        W, d, sky = cfg[k]; paint(k, W, d, sky, topdown=(k in ('bg_world', 'bg_title')))
