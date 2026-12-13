"""ART: làm nét lại toàn bộ art nguồn thumbnail bằng Real-ESRGAN x4 (CPU), rồi tách nền/xuất WebP.
python3 tools/sr_batch.py tên1 tên2 ...   (mặc định: mọi ảnh còn đánh dấu .PLACEHOLDER)"""
import sys, os, glob, time, cv2, torch
ROOT = os.path.join(os.path.dirname(__file__), '..'); sys.path.insert(0, '/home/claude/sr'); sys.path.insert(0, os.path.dirname(__file__))
import sr, process_art as P
torch.set_num_threads(2)
names = sys.argv[1:] or [os.path.basename(p)[:-12] for p in sorted(glob.glob(os.path.join(ROOT, 'raw', '*.PLACEHOLDER')))]
for n in names:
    src = os.path.join(ROOT, 'raw', 'thumbs', n + '.jpg')
    fromraw = os.environ.get('FROM_RAW') == '1'
    if fromraw:   # nguồn 512–768px (ảnh chụp Figma): giữ bản gốc, làm nét từ bản thu về 384px
        src = os.path.join(ROOT, 'raw', n + '.png'); orig = os.path.join(ROOT, 'raw', n + '_orig.png')
        if not os.path.exists(orig): os.rename(src, orig)
        src = orig
    if not os.path.exists(src): print('SKIP', n, flush=True); continue
    t = time.time(); im = cv2.imread(src)
    if fromraw: s_ = 384 / max(im.shape[:2]); im = cv2.resize(im, None, fx=s_, fy=s_, interpolation=cv2.INTER_AREA) if s_ < 1 else im
    # khử khối JPEG nhẹ trước khi đưa vào mạng
    if not fromraw: im = cv2.fastNlMeansDenoisingColored(im, None, 3, 3, 5, 11)
    out = sr.upscale(im)
    cv2.imwrite(os.path.join(ROOT, 'raw', n + '.png'), out)
    ph = os.path.join(ROOT, 'raw', n + '.PLACEHOLDER')
    if os.path.exists(ph): os.remove(ph)
    open(os.path.join(ROOT, 'raw', n + '.SR'), 'w').write('Real-ESRGAN x4plus từ thumbnail Figma 256px\n')
    if n in P.SPEC: P.process(n)
    print(f'DONE {n} {out.shape} {time.time() - t:.0f}s', flush=True)
