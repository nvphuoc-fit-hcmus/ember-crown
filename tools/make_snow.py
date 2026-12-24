"""ART · nền thành mùa tuyết: chuyển cỏ xanh thành tuyết, giữ đường đất, đá, nước. Chạy lại khi bg_city đổi."""
import cv2, numpy as np, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets/img/')
im = cv2.imread(R + 'bg_city.webp'); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); h, s, v = cv2.split(hsv)
grass = cv2.inRange(hsv, (20, 60, 40), (75, 255, 255)); grass = cv2.GaussianBlur(cv2.morphologyEx(grass, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), (0, 0), 5)
rng = np.random.default_rng(7); H, W = v.shape
def noise(k): return cv2.resize(rng.random((H // k + 2, W // k + 2), dtype=np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
n = cv2.normalize(noise(190) * .5 + noise(70) * .32 + noise(24) * .18, None, 0, 1, cv2.NORM_MINMAX)
cover = np.clip((n - .2) * 3, 0, 1) * .3 + .7                       # chỗ dày chỗ mỏng, vẫn thấy cỏ lấp ló
lum = cv2.GaussianBlur(v, (0, 0), 1.1).astype(np.float32) / 255; base = cv2.GaussianBlur(lum, (0, 0), 45); sh = np.clip(.9 + (lum - base) * 1.25 + (base - .6) * .25, .2, 1)
snow = np.stack([np.clip(sh * 225 + 33, 0, 255), np.clip(sh * 246 + 4, 0, 255), np.clip(sh * 262 - 18, 0, 255)], -1)   # trắng ngả xanh
a = (grass.astype(np.float32) / 255 * cover)[..., None]; cool = im.astype(np.float32) * np.array([1.05, .97, .92], np.float32)
soil = (1 - grass.astype(np.float32) / 255) * np.clip((n - .55) * 3, 0, 1) * .5; out = cool * (1 - a) + snow * a; w = np.clip(soil[..., None] * (v[..., None] > 105), 0, 1); out = out * (1 - w) + snow * w
cv2.imwrite(R + 'bg_city_snow.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); print(W, H, os.path.getsize(R + 'bg_city_snow.webp') // 1024, 'KB')
cv2.imwrite('/tmp/snow.jpg', cv2.resize(np.clip(out, 0, 255).astype(np.uint8), (1200, 1200 * H // W)))
