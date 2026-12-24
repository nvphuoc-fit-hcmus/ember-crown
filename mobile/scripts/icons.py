"""Sinh icon + màn chờ cho Android/iOS từ raw/icon_src.png (art gốc) → python3 mobile/scripts/icons.py"""
import os, glob; from PIL import Image, ImageDraw, ImageFilter
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); R = os.path.join(M, 'resources'); src = os.path.join(R, 'icon.png')
im = Image.open(src).convert('RGB'); big = im.resize((1024, 1024), Image.LANCZOS)
A = os.path.join(M, 'android/app/src/main/res')
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    s = int(48 * k); o = f'{A}/mipmap-{d}'; os.makedirs(o, exist_ok=True); q = big.resize((s, s), Image.LANCZOS)
    m = Image.new('L', (s * 4, s * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), s * 0.9, fill=255); r = q.convert('RGBA'); r.putalpha(m.resize((s, s), Image.LANCZOS)); r.save(f'{o}/ic_launcher.png')
    m = Image.new('L', (s * 4, s * 4)); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255); r = q.convert('RGBA'); r.putalpha(m.resize((s, s), Image.LANCZOS)); r.save(f'{o}/ic_launcher_round.png')
    # adaptive: 108dp, vùng an toàn 66dp → phủ kín bằng chính tranh, thu nhỏ nhẹ
    f = int(108 * k); bg = big.resize((f, f), Image.LANCZOS).filter(ImageFilter.GaussianBlur(f / 14)); c = int(f * 0.8); fg = big.resize((c, c), Image.LANCZOS); m = Image.new('L', (c, c)); e = int(c * .1); ImageDraw.Draw(m).rounded_rectangle((e, e, c - e, c - e), e, fill=255); m = m.filter(ImageFilter.GaussianBlur(e / 2.2)); bg.paste(fg, ((f - c) // 2,) * 2, m); bg.convert('RGBA').save(f'{o}/ic_launcher_foreground.png')
    n = int(24 * k); st = Image.new('RGBA', (n * 4, n * 4)); w = n * 4; ImageDraw.Draw(st).polygon([(w * .1, w * .85), (w * .06, w * .3), (w * .32, w * .55), (w * .5, w * .1), (w * .68, w * .55), (w * .94, w * .3), (w * .9, w * .85)], fill='white'); dd = f'{A}/drawable-{d}'; os.makedirs(dd, exist_ok=True); st.resize((n, n), Image.LANCZOS).save(f'{dd}/ic_stat_ember.png')
t = Image.open(os.path.join(M, '../assets/img/bg_title.webp')).convert('RGB')
def cover(w, h): k = max(w / t.width, h / t.height); q = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS); x, y = (q.width - w) // 2, (q.height - h) // 2; return q.crop((x, y, x + w, y + h))
for f in glob.glob(A + '/drawable*/splash.png'): w, h = Image.open(f).size; cover(w, h).save(f)
big.save(os.path.join(M, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'))
for f in glob.glob(M + '/ios/App/App/Assets.xcassets/Splash.imageset/*.png'): cover(2732, 2732).save(f)
big.resize((512, 512), Image.LANCZOS).save(os.path.join(R, 'play-icon-512.png')); cover(1024, 500).save(os.path.join(R, 'play-feature-1024x500.png')); print('icons ok')
