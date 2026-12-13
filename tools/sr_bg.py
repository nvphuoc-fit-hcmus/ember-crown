"""ART: làm nét ảnh nền bằng Real-ESRGAN 2 lượt (×16) từ thumbnail Figma, rồi ghép bản đồ thế giới.
python3 tools/sr_bg.py [bg_city bg_battle bg_title bg_world]"""
import sys, os, time, cv2, numpy as np, torch
ROOT = os.path.join(os.path.dirname(__file__), '..'); sys.path.insert(0, '/home/claude/sr'); import sr
torch.set_num_threads(2)
def sr16(thumb):
    p = os.path.join(ROOT, 'raw', thumb + '_sr16.png')
    if os.path.exists(p): return cv2.imread(p)
    t = time.time(); im = cv2.imread(os.path.join(ROOT, 'raw', 'thumbs', thumb + '.jpg'))
    im = cv2.fastNlMeansDenoisingColored(im, None, 4, 4, 5, 11)
    a = sr.upscale(im)
    a = cv2.fastNlMeansDenoisingColored(a, None, 2, 2, 5, 11)   # bớt nhiễu trước lượt 2
    b = sr.upscale(a, tile=256)
    cv2.imwrite(p, b); print(f'SR16 {thumb} {b.shape} {time.time() - t:.0f}s', flush=True); return b
def save(img, name, w, q=86):
    h = round(img.shape[0] * w / img.shape[1]); img = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(ROOT, 'raw', name + '.png'), img)
    ok, buf = cv2.imencode('.webp', img, [cv2.IMWRITE_WEBP_QUALITY, q]); open(os.path.join(ROOT, 'assets', 'img', name + '.webp'), 'wb').write(buf.tobytes())
    print(f'SAVE {name} {img.shape} {len(buf) // 1024} KB', flush=True)
def world():
    old, east, south = sr16('bg_world'), sr16('w_east'), sr16('w_south')
    NW = 4096; k = NW / 6600; NH = round(3900 * k)
    W0, H0 = round(4600 * k), round(2700 * k); old = cv2.resize(old, (W0, H0), interpolation=cv2.INTER_AREA)
    fe = 180; canvas = np.zeros((NH, NW, 3), np.float32)
    ex0 = W0 - fe; e = cv2.resize(east, (NW - ex0, NH), interpolation=cv2.INTER_AREA).astype(np.float32)
    sy0 = H0 - fe; sw = ex0 + fe; sh = NH - sy0
    s_ = cv2.resize(south, (sw, round(south.shape[0] * sw / south.shape[1])), interpolation=cv2.INTER_AREA)
    s_ = cv2.resize(s_[:sh], (sw, sh)) if s_.shape[0] >= sh else cv2.resize(s_, (sw, sh)); s_ = s_.astype(np.float32)
    canvas[sy0:, :sw] = s_; canvas[:, ex0:] = e
    fa = np.linspace(1, 0, fe)[None, :, None]; canvas[sy0:, ex0:sw] = s_[:, ex0:sw] * fa + e[sy0:, :fe] * (1 - fa)
    a = np.ones((H0, W0), np.float32); a[:, W0 - fe:] *= np.linspace(1, 0, fe)[None]; a[H0 - fe:, :] *= np.linspace(1, 0, fe)[:, None]
    canvas[:H0, :W0] = old.astype(np.float32) * a[..., None] + canvas[:H0, :W0] * (1 - a[..., None])
    save(np.clip(canvas, 0, 255).astype(np.uint8), 'bg_world', NW, 84)
jobs = sys.argv[1:] or ['bg_city', 'bg_battle', 'bg_title', 'bg_world']
for j in jobs:
    if j == 'bg_city': save(sr16('bg_city2'), 'bg_city', 3400)
    elif j == 'bg_battle': save(sr16('bg_battle'), 'bg_battle', 2400)
    elif j == 'bg_title': save(sr16('bg_title'), 'bg_title', 2400)
    elif j == 'bg_world': world()
