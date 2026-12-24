"""ART: nền độ nét cao từ ảnh chụp gốc Figma (~1500px) → Real-ESRGAN ×4 → chia ô.
Bản đồ thế giới: 6600×3900 chia 4×3 ô (vẽ 1:1, không phóng). python3 tools/hd_bg.py src|sr <tên>|world|one <tên>"""
import sys, os, time, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(__file__), '..'); R = os.path.join(ROOT, 'raw'); O = os.path.join(ROOT, 'assets', 'img')
def src():
    L = open('/tmp/cap/list.txt').read().split('\n'); g = lambda i: cv2.imread(L[i])
    j = lambda a, b, x0, x1: np.hstack([g(a), g(b)])[42:821, x0 + 3:x1 - 2]
    cv2.imwrite(R + '/hs_world.png', g(31)[2:-12, 10:-10])
    cv2.imwrite(R + '/hs_city.png', j(42, 43, 371, 960 + 587)); cv2.imwrite(R + '/hs_battle.png', j(32, 33, 263, 960 + 696)); cv2.imwrite(R + '/hs_title.png', j(35, 34, 263, 960 + 696))
    cv2.imwrite(R + '/hs_south.png', j(73, 75, 262, 960 + 696))
    e = np.hstack([g(69), g(70)])[42:821, 701:960 + 259]; E = cv2.resize(e, (1024, 1536), interpolation=cv2.INTER_CUBIC)
    m = g(71)[4:-4, 9:1029]; t = cv2.cvtColor(cv2.resize(m, None, fx=.5, fy=.5), 6); r = cv2.matchTemplate(cv2.cvtColor(cv2.resize(E, (512, 768)), 6), t, 5); _, v, _, (x, y) = cv2.minMaxLoc(r); x *= 2; y *= 2
    print('east khớp', round(v, 3), x, y); h, w = m.shape[:2]; a = np.ones(h, np.float32); f = 60; a[:f] = np.linspace(0, 1, f); a[-f:] = np.linspace(1, 0, f); a = a[:, None, None]
    E[y:y + h, x:x + w] = (m * a + E[y:y + h, x:x + w] * (1 - a)).astype(np.uint8); cv2.imwrite(R + '/hs_east.png', E)
    for n in 'world city battle title south east'.split(): print(n, cv2.imread(R + f'/hs_{n}.png').shape)
def do_sr(n):
    import torch; sys.path.insert(0, '/home/claude/sr'); import sr; torch.set_num_threads(2); t = time.time()
    b = sr.upscale(cv2.imread(R + f'/hs_{n}.png'), tile=256); cv2.imwrite(R + f'/hd_{n}.png', b, [cv2.IMWRITE_PNG_COMPRESSION, 1]); print('SR', n, b.shape, round(time.time() - t), 's', flush=True)
def webp(im, name, q): b = cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])[1]; open(f'{O}/{name}.webp', 'wb').write(b.tobytes()); return len(b) // 1024
def one(n, W, q=86):
    im = cv2.imread(R + f'/hd_{n}.png'); im = cv2.resize(im, (W, round(im.shape[0] * W / im.shape[1])), interpolation=cv2.INTER_AREA); print('bg_' + n, im.shape, webp(im, 'bg_' + n, q), 'KB')
def world():
    NW, NH = 6600, 3900; W0, H0 = 4600, 2700; fe = 300; rs = lambda n, w, h: cv2.resize(cv2.imread(R + f'/hd_{n}.png'), (w, h), interpolation=cv2.INTER_AREA)
    C = np.zeros((NH, NW, 3), np.uint8); C[:H0, :W0] = cv2.imread(R + ('/hd_green.png' if os.path.exists(R + '/hd_green.png') else '/hd_world.png'))  # vùng xanh đã trồng cây (plant_world.py)
    def blend(im, x, y, ax, ay):
        h, w = im.shape[:2]; A = np.ones((h, w), np.float32)
        if ax: A[:, :fe] *= np.linspace(0, 1, fe)[None]
        if ay: A[:fe] *= np.linspace(0, 1, fe)[:, None]
        for i in range(3): r = C[y:y + h, x:x + w, i]; r[:] = (im[..., i] * A + r * (1 - A)).astype(np.uint8)
    sh = NH - H0 + fe; s = cv2.imread(R + '/hd_south.png'); s = cv2.resize(s, (W0, round(s.shape[0] * W0 / s.shape[1])), interpolation=cv2.INTER_AREA); s = s[s.shape[0] - sh:]
    blend(s, 0, H0 - fe, 0, 1); blend(rs('east', NW - W0 + fe, NH), W0 - fe, 0, 1, 0)
    # xoá con trỏ chuột dính trong ảnh chụp vùng nam: vá bằng mảng đất ngay bên trái
    p = C[2575:2695, 2140:2240].copy(); C[:] = cv2.seamlessClone(p, C, np.full(p.shape[:2], 255, np.uint8), (2328, 2635), cv2.NORMAL_CLONE)
    cv2.imwrite(R + '/hd_worldmap.png', C, [cv2.IMWRITE_PNG_COMPRESSION, 1]); tot = 0
    for r in range(3):
        for c in range(4): tot += webp(C[r * 1300:(r + 1) * 1300, c * 1650:(c + 1) * 1650], f'w_{r}{c}', 82)
    print('12 ô', tot, 'KB'); cv2.imwrite('/tmp/cap/world_small.jpg', cv2.resize(C, (1650, 975), interpolation=cv2.INTER_AREA))
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'src': src()
    elif a[0] == 'sr': [do_sr(n) for n in a[1:]]
    elif a[0] == 'world': world()
    elif a[0] == 'one': one(a[1], int(a[2]))
