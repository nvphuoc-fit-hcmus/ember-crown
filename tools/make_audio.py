"""Audio: tổng hợp toàn bộ SFX + nhạc cho Ember Crown (gốc 100%, không dùng sample ngoài)."""
import numpy as np, os, subprocess
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, d=0.2, s=0.0, r=0.0, hold=0.0):
    a_n, d_n = max(1, int(a * SR)), max(1, int(d * SR))
    e = np.zeros(n)
    e[:min(n, a_n)] = np.linspace(0, 1, a_n)[:min(n, a_n)]
    if n > a_n:
        k = np.arange(n - a_n) / SR
        e[a_n:] = s + (1 - s) * np.exp(-k / max(d, 1e-4))
    if r > 0:
        rn = int(r * SR)
        if rn < n: e[-rn:] *= np.linspace(1, 0, rn)
    return e
def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f / (SR / 2), 'high', output='sos'), x)
def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [f1 / (SR / 2), f2 / (SR / 2)], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

def reverb(x, size=1.6, wet=0.25, damp=5000):
    n = int(size * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * (6.9 / size))
    ir = lp(ir, damp)
    ir /= np.sqrt(np.sum(ir ** 2))
    if x.ndim == 1:
        y = fftconvolve(x, ir)
        out = np.zeros(len(x) + n); out[:len(x)] += x * (1 - wet)
        m = min(len(out), len(y)); out[:m] += y[:m] * wet * 0.6
        return out
    chans = []
    for c in range(2):
        ir2 = np.roll(ir, c * 37)
        y = fftconvolve(x[:, c], ir2)
        o = np.zeros(len(x) + n); o[:len(x)] += x[:, c] * (1 - wet); o[:len(y)] += y[:len(o)] * wet * 0.6
        chans.append(o)
    return np.stack(chans, 1)

def place(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf): return
    n = min(len(sig), len(buf) - i)
    buf[i:i + n] += sig[:n]

def norm(x, peak_db=-1.0):
    p = np.max(np.abs(x)) + 1e-9
    return x / p * 10 ** (peak_db / 20)

def save(name, x, peak_db=-1.0, stereo=False, loop=False):
    x = norm(x, peak_db)
    if x.ndim == 1: x = np.stack([x, x], 1) if stereo else x
    wav = f'/tmp/{name}.wav'
    import wave
    data = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1 if data.ndim == 1 else 2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
    mp3 = os.path.join(OUT, name + '.mp3')
    br = '128k' if loop else '96k'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', br, mp3], check=True)
    if loop:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name + '.ogg')], check=True)
    print(f'{name:12s} {len(x) / SR:5.2f}s  {os.path.getsize(mp3) // 1024} KB')

# ---------- tone builders ----------
def pluck(f, d=1.2, bright=0.5):
    """Karplus-Strong (đàn lute)."""
    n = int(d * SR); p = int(SR / f)
    buf = rng.uniform(-1, 1, p) * 1.0
    buf = lp(np.concatenate([buf, buf]), 2000 + 6000 * bright)[:p]
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.002, d * 0.6)

def pluck_fast(f, d=1.2, bright=0.5):
    # bản vector hóa gần đúng của KS: tổng các họa âm suy giảm nhanh dần theo bậc
    t = t_(d); x = np.zeros_like(t)
    for k in range(1, 14):
        amp = (1 / k) * (bright ** (k * 0.35))
        x += amp * np.sin(2 * np.pi * f * k * t * (1 + 0.0007 * k * k)) * np.exp(-t * (1.6 + 0.9 * k))
    x[:200] *= np.linspace(0, 1, 200)
    return x

def brass(f, d, bright=1.0, vib=0.0):
    t = t_(d)
    ph = 2 * np.pi * f * t + vib * np.sin(2 * np.pi * 5.5 * t) * (t > 0.15)
    x = sum((1 / k) * np.sin(k * ph) for k in range(1, 12))
    e = np.minimum(1, t / 0.06) * np.exp(-np.maximum(0, t - d * 0.7) * 8)
    cut = 900 + 3500 * bright * np.minimum(1, t / 0.12)
    y = lp(x * e, 3800 * bright + 600)
    return y * e

def pad(f, d, det=0.004, cutoff=1800):
    t = t_(d)
    x = np.zeros_like(t)
    for dd in (-det, 0, det):
        ph = (f * (1 + dd) * t) % 1.0
        x += 2 * ph - 1
    x = lp(x, cutoff)
    e = np.minimum(1, t / (d * 0.3)) * np.minimum(1, (d - t) / (d * 0.3))
    return x * e / 3

def flute(f, d):
    t = t_(d)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / 0.3)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    x += 0.04 * lp(noise(d), 3000)
    e = np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.08).clip(0, 1)
    return x * e

def drum(f0=90, d=0.5, noise_amt=0.3, f1=None):
    t = t_(d); f1 = f1 or f0 * 0.6
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    x += noise_amt * lp(noise(d), 1800) * np.exp(-t * 25)
    return x

def metal(f, d=0.8, n=8):
    t = t_(d); x = np.zeros_like(t)
    ratios = [1, 2.76, 5.40, 8.93, 13.34, 1.51, 3.9, 6.7][:n]
    for i, r in enumerate(ratios):
        x += np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6)) * np.exp(-t * (3 + i * 2.5)) / (1 + i * 0.4)
    return x

# ================= SFX =================
def sfx():
    # click: gỗ gõ nhẹ
    x = bp(noise(0.06), 1500, 4500) * env(int(0.06 * SR), 0.001, 0.012) + 0.6 * np.sin(2 * np.pi * 1100 * t_(0.06)) * env(int(0.06 * SR), 0.001, 0.02)
    save('click', x, -4)
    # build: 3 nhát búa gỗ
    b = np.zeros(int(0.9 * SR))
    for i, at in enumerate([0, 0.25, 0.5]):
        h = drum(220 - i * 10, 0.25, 0.8, 140) + 0.6 * metal(900, 0.25, 4) * 0.4
        place(b, h, at)
    save('build', reverb(b, 0.6, 0.15))
    # complete: chuông arpeggio
    c = np.zeros(int(1.6 * SR))
    for i, m in enumerate([72, 76, 79, 84]):
        place(c, metal(mtof(m), 1.2, 3) * 0.7 + np.sin(2 * np.pi * mtof(m) * t_(1.2)) * np.exp(-t_(1.2) * 3), i * 0.08)
    save('complete', reverb(c, 1.2, 0.25))
    # coin
    c = np.zeros(int(0.7 * SR))
    for i, f in enumerate([2093, 2637, 3136]):
        place(c, metal(f, 0.5, 3), i * 0.05 + rng.uniform(0, 0.01))
    save('coin', reverb(c, 0.5, 0.15), -3)
    # train: kèn lệnh ngắn
    tr = np.zeros(int(1.2 * SR))
    place(tr, brass(mtof(55), 0.18), 0); place(tr, brass(mtof(55), 0.18), 0.2); place(tr, brass(mtof(62), 0.55, vib=0.004), 0.4)
    save('train', reverb(tr, 1.0, 0.2))
    # sword clash
    s = metal(1180, 0.7, 8) + 0.8 * hp(noise(0.7), 3000) * np.exp(-t_(0.7) * 30)
    save('sword', reverb(s, 0.5, 0.15), -2)
    # arrow whoosh + thunk
    d = 0.45; t = t_(d)
    w = noise(d); fc = 800 + 4000 * (t / d)
    wh = np.zeros_like(w)
    for i in range(0, len(w), 512):
        seg = w[i:i + 512]
        wh[i:i + 512] = bp(seg, max(200, fc[i] * 0.7), min(18000, fc[i] * 1.3), 1)
    wh *= np.sin(np.pi * np.minimum(1, t / 0.35)) ** 2
    a = np.zeros(int(0.6 * SR)); place(a, wh * 0.7, 0); place(a, drum(160, 0.15, 0.6, 90), 0.36)
    save('arrow', a, -3)
    # magic fireball
    d = 1.0; t = t_(d)
    roar = lp(noise(d), 600 + 2500 * np.sin(np.pi * t / d).mean()) * np.sin(np.pi * t / d) ** 0.7
    crack = (rng.random(len(t)) > 0.997) * rng.uniform(-1, 1, len(t)); crack = hp(crack, 2000) * 3
    boom = drum(70, 0.6, 1.0, 40)
    m = np.zeros(int(1.3 * SR)); place(m, roar + crack * np.exp(-t * 2), 0); place(m, boom, 0.55)
    save('magic', reverb(m, 0.8, 0.2))
    # hit thud
    save('hit', drum(110, 0.3, 0.9, 60), -3)
    # error
    e = np.zeros(int(0.35 * SR))
    for at, f in [(0, 220), (0.13, 175)]:
        tt = t_(0.15); place(e, lp(np.sign(np.sin(2 * np.pi * f * tt)), 1500) * env(len(tt), 0.005, 0.1), at)
    save('error', e, -6)
    # level up sparkle
    l = np.zeros(int(1.4 * SR))
    for i, m in enumerate([67, 71, 74, 79, 83, 86]):
        place(l, pluck_fast(mtof(m), 1.0, 0.8), i * 0.06)
    save('levelup', reverb(l, 1.2, 0.3))
    # victory fanfare
    v = np.zeros(int(3.0 * SR))
    seq = [(60, 0, .2), (64, .2, .2), (67, .4, .2), (72, .6, 1.4)]
    for m, at, d in seq:
        place(v, brass(mtof(m), d + .1, vib=.004), at); place(v, brass(mtof(m - 12), d + .1) * .6, at)
    for at in [0, .2, .4, .6]: place(v, drum(90, .5, .5), at)
    place(v, metal(mtof(84), 1.5, 3) * .3, .6)
    save('victory', reverb(v, 1.5, 0.3))
    # defeat
    df = np.zeros(int(2.8 * SR))
    for m, at, d in [(62, 0, .45), (61, .45, .45), (60, .9, .45), (55, 1.35, 1.2)]:
        place(df, brass(mtof(m), d, .6) * .8, at); place(df, brass(mtof(m - 12), d, .5) * .6, at)
    place(df, drum(60, 1.2, .4), 1.35)
    save('defeat', reverb(df, 1.8, 0.35))
    # march: tù và + trống dồn
    mh = np.zeros(int(2.2 * SR))
    place(mh, brass(mtof(50), 1.2, .5, vib=.003) + brass(mtof(57), 1.2, .5) * .5, 0)
    for i in range(8): place(mh, drum(120, .25, .5) * (0.5 + i / 16), 0.9 + i * 0.12)
    save('march', reverb(mh, 1.2, 0.3))
    # dragon roar
    d = 2.2; t = t_(d)
    f = 70 + 50 * np.sin(np.pi * t / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    growl = np.sign(np.sin(ph)) * (1 + 0.5 * np.sin(2 * np.pi * 23 * t))
    x = lp(growl, 900) + 0.8 * bp(noise(d), 300, 1400)
    x *= np.sin(np.pi * t / d) ** 0.5
    save('roar', reverb(x, 1.5, 0.3))
    # quest complete: harp gliss
    q = np.zeros(int(1.6 * SR))
    for i, m in enumerate([62, 66, 69, 74, 78, 81, 86]):
        place(q, pluck_fast(mtof(m), 1.2, .7), i * 0.045)
    save('quest', reverb(q, 1.4, 0.3))

# ================= MUSIC =================
def loopify(x, length_s):
    n = int(length_s * SR)
    out = x[:n].copy()
    tail = x[n:]
    out[:len(tail)] += tail[:n]
    return out

def stereo(x, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r], 1)

def music_city():
    bpm = 84; beat = 60 / bpm; bars = 16; L = bars * 4 * beat
    buf = np.zeros((int((L + 4) * SR), 2))
    # D dorian: Dm  C  Bb  C / Dm F C Am ...
    prog = [(50, [0, 3, 7]), (48, [0, 4, 7]), (46, [0, 4, 7]), (48, [0, 4, 7]),
            (50, [0, 3, 7]), (53, [0, 4, 7]), (48, [0, 4, 7]), (45, [0, 3, 7])] * 2
    for b, (root, ch) in enumerate(prog):
        t0 = b * 4 * beat
        p = pad(mtof(root - 12), 4 * beat + 0.5, cutoff=900) * 0.25
        place(buf, stereo(p, -0.2), t0)
        # lute arpeggio
        pat = [0, 1, 2, 1, 2, 1, 0, 2]
        for i, k in enumerate(pat):
            m = root + 12 + ch[k] + (12 if i == 4 else 0)
            place(buf, stereo(pluck_fast(mtof(m), 1.3, .55) * 0.28, 0.3), t0 + i * beat / 2)
    # flute melody (bars 5-16)
    mel = [(74, 1), (76, .5), (77, .5), (76, 1), (74, 1), (72, 2), (69, 2),
           (70, 1), (72, .5), (74, .5), (72, 1), (70, 1), (69, 4),
           (74, 1), (77, 1), (81, 2), (79, 1), (77, 1), (76, 2),
           (74, 1), (72, 1), (69, 2), (74, 4)]
    t0 = 4 * 4 * beat
    for m, d in mel:
        place(buf, stereo(flute(mtof(m), d * beat * 0.95) * 0.22, -0.3), t0)
        t0 += d * beat
        if t0 > L - 0.5: break
    # soft frame drum
    for b in range(bars):
        for i, a in enumerate([0, 1.5, 2, 3]):
            place(buf, stereo(drum(95, .3, .15) * (0.22 if i == 0 else 0.12)), b * 4 * beat + a * beat)
    x = reverb(buf, 2.4, 0.35, 4000)
    save('music_city', loopify(x, L), -3, loop=True)

def music_battle():
    bpm = 132; beat = 60 / bpm; bars = 12; L = bars * 4 * beat
    buf = np.zeros((int((L + 3) * SR), 2))
    prog = [45, 45, 41, 43, 45, 45, 41, 40, 45, 48, 43, 40]  # A minor ostinato roots
    for b, r in enumerate(prog):
        t0 = b * 4 * beat
        # string ostinato (saw lowpass, 8th notes)
        for i in range(8):
            m = r + (0 if i % 2 == 0 else 12) + (7 if i in (3, 7) else 0)
            s = pad(mtof(m), beat / 2 * 0.9, det=0.003, cutoff=2400)
            s *= np.exp(-t_(len(s) / SR) * 4)
            place(buf, stereo(s * 0.55, 0.25), t0 + i * beat / 2)
        # brass stabs
        if b % 2 == 1:
            for m in (r + 12, r + 19, r + 24):
                place(buf, stereo(brass(mtof(m), beat * 1.5, .9) * 0.22, -0.2), t0 + 2 * beat)
        # drums: taiko pattern
        for a, v in [(0, 1), (.75, .5), (1.5, .7), (2, 1), (3, .6), (3.5, .8)]:
            place(buf, stereo(drum(70, .6, .4, 45) * v * 0.7), t0 + a * beat)
        for i in range(8):
            place(buf, stereo(bp(noise(.05), 3000, 9000) * np.exp(-t_(.05) * 60) * 0.12, 0.4), t0 + i * beat / 2)
    # horn melody over last 8 bars
    mel = [(69, 2), (72, 1), (71, 1), (69, 2), (64, 2), (65, 2), (67, 1), (65, 1), (64, 4),
           (69, 2), (72, 1), (74, 1), (76, 3), (74, 1), (72, 2), (71, 2), (69, 4)]
    t0 = 4 * 4 * beat
    for m, d in mel:
        if t0 + d * beat > L: break
        place(buf, stereo(brass(mtof(m), d * beat * .95, .7, vib=.004) * 0.3, -0.1), t0); t0 += d * beat
    x = reverb(buf, 1.6, 0.25, 5000)
    save('music_battle', loopify(x, L), -2, loop=True)

def music_title():
    bpm = 70; beat = 60 / bpm; bars = 8; L = bars * 4 * beat
    buf = np.zeros((int((L + 5) * SR), 2))
    prog = [(50, [0, 3, 7]), (46, [0, 4, 7]), (41, [0, 4, 7]), (48, [0, 4, 7])] * 2
    for b, (r, ch) in enumerate(prog):
        t0 = b * 4 * beat
        for k in ch:
            place(buf, stereo(pad(mtof(r + 12 + k), 4 * beat + .8, det=.006, cutoff=1400) * .22, (k - 3) / 10), t0)
        place(buf, stereo(pad(mtof(r - 12), 4 * beat + .8, cutoff=500) * .35), t0)
        place(buf, stereo(drum(55, 1.5, .3, 40) * .8), t0)
        place(buf, stereo(drum(55, 1.2, .3, 40) * .4), t0 + 3.5 * beat)
    mel = [(62, 3), (65, 1), (69, 4), (70, 2), (69, 1), (67, 1), (65, 4), (62, 3), (65, 1), (72, 4), (70, 2), (69, 2), (74, 4)]
    t0 = 0
    for m, d in mel:
        if t0 + d * beat > L: break
        place(buf, stereo(brass(mtof(m), d * beat * .97, .55, vib=.005) * .3, -0.15), t0)
        place(buf, stereo(brass(mtof(m - 12), d * beat * .97, .45) * .18, 0.15), t0)
        t0 += d * beat
    x = reverb(buf, 3.0, 0.45, 3500)
    save('music_title', loopify(x, L), -2, loop=True)

# ================= SPRINT 3: ambience + SFX kỹ năng =================
def ambience():
    # thành: gió nhẹ + chim hót + tiếng búa xa xăm, lặp 24s
    L = 24.0; n = int(L * SR); buf = np.zeros((n + SR * 2, 2))
    wind = lp(noise(L + 2), 500) * 0.25
    wind *= 0.6 + 0.4 * np.sin(2 * np.pi * np.arange(len(wind)) / SR / 7.0)
    buf[:len(wind), 0] += wind; buf[:len(wind), 1] += np.roll(wind, 3000)
    def bird(f0):
        d = 0.09 + rng.random() * 0.08; t = t_(d)
        f = f0 * (1 + 0.25 * np.sin(2 * np.pi * (8 + rng.random() * 10) * t)) * (1 + 0.3 * t / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
    for k in range(26):
        at = rng.random() * (L - 1); f0 = 2600 + rng.random() * 1800; pan = rng.uniform(-0.8, 0.8)
        for j in range(rng.integers(2, 5)):
            place(buf, stereo(bird(f0 * (1 + 0.1 * j)) * 0.09, pan), at + j * 0.13)
    for k in range(6):
        at = 2 + k * 3.7 + rng.random()
        place(buf, stereo(lp(drum(260, 0.2, 0.9, 160), 1500) * 0.06, 0.6), at); place(buf, stereo(lp(drum(260, 0.2, 0.9, 160), 1500) * 0.05, 0.6), at + 0.42)
    x = reverb(buf, 1.4, 0.25, 4000)
    save('amb_city', loopify(x, L), -9, loop=True)
    # bản đồ: gió lớn hơn, quạ, trống trận xa
    buf = np.zeros((n + SR * 2, 2))
    wind = lp(noise(L + 2), 350) * 0.4
    wind *= 0.5 + 0.5 * np.sin(2 * np.pi * np.arange(len(wind)) / SR / 5.3) ** 2
    buf[:len(wind), 0] += wind; buf[:len(wind), 1] += np.roll(wind, 5000)
    def crow():
        d = 0.32; t = t_(d); f = 520 - 120 * t / d
        x = lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + 0.5 * bp(noise(d), 600, 2400), 2200)
        return x * np.sin(np.pi * t / d) ** 0.6
    for k in range(5):
        at = rng.random() * (L - 2)
        place(buf, stereo(crow() * 0.06, rng.uniform(-0.7, 0.7)), at); place(buf, stereo(crow() * 0.05, 0.3), at + 0.45)
    for b in range(int(L / 1.6)):
        place(buf, stereo(lp(drum(60, 0.8, 0.2, 40), 300) * 0.12), b * 1.6)
    x = reverb(buf, 2.2, 0.35, 3000)
    save('amb_world', loopify(x, L), -9, loop=True)

def sfx2():
    # shield: hợp âm lấp lánh + kim loại vang
    c = np.zeros(int(2.0 * SR))
    for i, m in enumerate([67, 71, 74, 79]):
        place(c, metal(mtof(m), 1.6, 4) * 0.5 + np.sin(2 * np.pi * mtof(m) * t_(1.6)) * np.exp(-t_(1.6) * 2) * 0.6, i * 0.03)
    save('shield', reverb(c, 1.6, 0.35))
    # meteor: tiếng rít rơi + nổ lớn
    d = 1.0; t = t_(d); f = 2400 * np.exp(-t * 1.6) + 300
    whistle = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 * (t / d) + bp(noise(d), 800, 5000) * 0.4 * (t / d) ** 2
    boom = drum(48, 1.6, 1.0, 28) + lp(noise(1.6), 900) * np.exp(-t_(1.6) * 3) * 0.9
    m = np.zeros(int(2.8 * SR)); place(m, whistle, 0); place(m, boom, 0.95)
    save('meteor', reverb(m, 1.8, 0.3))
    # cutin: whoosh + gong
    d = 0.5; t = t_(d); w = bp(noise(d), 400, 6000) * np.sin(np.pi * t / d) ** 2
    g = metal(196, 2.2, 6) * 0.8; g[:int(0.8 * SR)] += drum(80, 0.8, 0.3) * 0.6
    cc = np.zeros(int(2.6 * SR)); place(cc, w * 0.7, 0); place(cc, g, 0.4)
    save('cutin', reverb(cc, 1.6, 0.3))
    # harvest: tiếng "pop" vui + leng keng
    hpv = np.zeros(int(0.8 * SR)); place(hpv, pluck_fast(mtof(79), 0.4, 0.9) * 0.8, 0); place(hpv, pluck_fast(mtof(86), 0.5, 0.9) * 0.6, 0.07)
    place(hpv, metal(2637, 0.4, 3) * 0.3, 0.1)
    save('harvest', reverb(hpv, 0.6, 0.2), -3)
    # breath: hơi thở lửa
    d = 1.8; t = t_(d)
    x = lp(noise(d), 1400) * (0.4 + 0.6 * np.sin(np.pi * t / d)) + 0.5 * lp(np.sign(np.sin(2 * np.pi * np.cumsum(90 - 30 * t / d) / SR)), 600) * np.sin(np.pi * t / d)
    x += ((rng.random(len(t)) > 0.996) * rng.uniform(-1, 1, len(t))) * 2
    save('breath', reverb(x, 1.2, 0.25))

# ================= v4: nhạc mùa lễ + SFX cửa hàng, sự kiện =================
def bell(f, d=2.4):
    """Chuông thủy tinh (celesta)."""
    t = t_(d); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 2.2), (2.0, .45, 3.4), (3.01, .22, 5.5), (5.4, .12, 9)))
    x[:80] *= np.linspace(0, 1, 80); return x
def sleigh(d=.16): t = t_(d); return hp(noise(d), 6500) * np.exp(-t * 26) + .3 * sum(np.sin(2 * np.pi * f * t) for f in (7200, 8130, 9050)) * np.exp(-t * 30)
def block(f=900, d=.12): t = t_(d); return np.sin(2 * np.pi * f * t * (1 - .2 * t)) * np.exp(-t * 45)

def music_winter():
    """Van-xơ mùa tuyết, Rê trưởng, 3/4 — giai điệu gốc."""
    bpm = 100; beat = 60 / bpm; bars = 32; L = bars * 3 * beat; buf = np.zeros((int((L + 5) * SR), 2))
    M, m_ = [0, 4, 7], [0, 3, 7]; prog = [(50, M), (57, M), (59, m_), (54, m_), (55, M), (50, M), (52, m_), (57, M), (50, M), (54, m_), (55, M), (57, M), (59, m_), (55, M), (57, M), (50, M)] * 2
    for b, (r, ch) in enumerate(prog):
        t0 = b * 3 * beat
        for k in ch: place(buf, stereo(pad(mtof(r + k), 3 * beat + .6, cutoff=1300) * .10, (k - 3) * .1), t0)
        place(buf, stereo(pluck_fast(mtof(r - 12), 1.6, .4) * .32, -.15), t0)
        for i, k in enumerate((1, 2)): place(buf, stereo(pluck_fast(mtof(r + 12 + ch[k]), 1.0, .5) * .17, .35), t0 + (i + 1) * beat)
        for i in range(3): place(buf, stereo(sleigh() * (.055 if i else .085), .5), t0 + i * beat); place(buf, stereo(sleigh() * .03, -.5), t0 + (i + .5) * beat)
    mel = [(78, 2), (81, 1), (83, 1.5), (81, .5), (78, 1), (76, 2), (74, 1), (73, 3), (74, 1), (76, 1), (78, 1), (81, 2), (78, 1), (76, 3), (0, 1), (73, 1), (76, 1),
           (78, 2), (81, 1), (86, 2), (85, 1), (83, 1.5), (81, .5), (79, 1), (81, 3), (83, 1), (81, 1), (78, 1), (79, 1), (76, 1), (73, 1), (74, 3), (0, 3)]
    for rep in (0, 1):
        t0 = rep * 16 * 3 * beat
        for n, d in mel:
            if n:
                place(buf, stereo(bell(mtof(n), 2.6) * .20, .1), t0)
                if rep: place(buf, stereo(flute(mtof(n - 12), d * beat * .96) * .11, -.35), t0); place(buf, stereo(bell(mtof(n + 7 if (n + 7 - 62) % 12 in (0, 2, 4, 5, 7, 9, 11) else n + 8), 1.8) * .05, .5), t0 + beat * .5)
            t0 += d * beat
    save('music_winter', loopify(reverb(buf, 2.8, .4, 6000), L), -3, loop=True)

def music_festival():
    """Hội xuân/hội trăng: ngũ cung Son, trống hội, sáo và đàn gảy — giai điệu gốc."""
    bpm = 116; beat = 60 / bpm; bars = 24; L = bars * 4 * beat; buf = np.zeros((int((L + 4) * SR), 2)); P5 = [55, 57, 59, 62, 64]
    prog = [55, 55, 52, 52, 57, 57, 50, 50] * 3
    for b, r in enumerate(prog):
        t0 = b * 4 * beat; place(buf, stereo(pluck_fast(mtof(r - 12), 1.4, .5) * .34, -.2), t0); place(buf, stereo(pluck_fast(mtof(r - 5), 1.0, .5) * .2, -.2), t0 + 2 * beat)
        for i in range(8): k = P5[(b * 3 + i * 2) % 5] + 12 + (12 if i % 4 == 3 else 0); place(buf, stereo(pluck_fast(mtof(k), .8, .8) * .13, .45), t0 + i * beat / 2)
        for a, v in ((0, .34), (1.5, .2), (2, .28), (3, .18), (3.5, .2)): place(buf, stereo(drum(105, .4, .2) * v), t0 + a * beat)
        for a in (0.5, 1, 2.5, 3): place(buf, stereo(block(1100 if a % 1 else 820) * .1, -.5), t0 + a * beat)
        if b % 4 == 0: place(buf, stereo(metal(330, 1.8, 6) * .07, .2), t0)
    mel = [(74, 1), (76, .5), (79, .5), (81, 1), (79, 1), (76, 1), (74, .5), (71, .5), (74, 2), (76, 1), (79, 1), (81, .5), (83, .5), (81, 1), (79, 4), (81, 1), (83, .5), (86, .5), (83, 1), (81, 1), (79, .5), (81, .5), (79, .5), (76, .5), (74, 2), (71, 1), (74, 1), (76, 1), (74, .5), (71, .5), (69, 4)]
    for rep in (0, 1, 2):
        t0 = rep * 8 * 4 * beat
        for n, d in mel:
            if rep != 1: place(buf, stereo(flute(mtof(n), d * beat * .94) * .2, -.25), t0)
            if rep: place(buf, stereo(pluck_fast(mtof(n), 1.1, .9) * .2, .3), t0); place(buf, stereo(pluck_fast(mtof(n), .5, .9) * .09, .3), t0 + min(d, .5) * beat * .5)
            t0 += d * beat
    save('music_festival', loopify(reverb(buf, 1.8, .28, 6000), L), -3, loop=True)

def sfx4():
    b = np.zeros(int(1.9 * SR)); t = t_(.5); place(b, bp(noise(.5), 180, 900) * np.sin(np.pi * t / .5) * .35 * (1 + .6 * np.sign(np.sin(2 * np.pi * 23 * t))), 0); place(b, drum(120, .3, .5) * .6, .5)
    for i, n in enumerate((74, 78, 81, 86, 90)): place(b, bell(mtof(n), 1.2) * .4, .58 + i * .06)
    save('chest', reverb(b, 1.4, .3), -2)
    b = np.zeros(int(2.0 * SR))
    for i, n in enumerate((69, 74, 78, 81, 86)): place(b, bell(mtof(n), 1.4) * .5, i * .09); place(b, brass(mtof(n - 12), .5, .7) * .12, i * .09)
    place(b, hp(noise(1.2), 7000) * np.exp(-t_(1.2) * 3) * .06, .45); save('star', reverb(b, 1.8, .35), -2)
    b = np.zeros(int(.5 * SR)); place(b, bell(mtof(88), .4) * .6, 0); place(b, bell(mtof(93), .4) * .5, .05); save('token', reverb(b, .5, .2), -6)
    d = .5; t = t_(d); w = bp(noise(d), 500, 5000) * np.sin(np.pi * t / d) ** 2 * .5; b = np.zeros(int(1.5 * SR)); place(b, w, 0); [place(b, bell(mtof(n), 1.1) * .35, .32) for n in (74, 81, 86)]; save('popup', reverb(b, 1.2, .3), -4)

if __name__ == '__main__':
    import sys
    what = sys.argv[1:] or ['sfx', 'city', 'battle', 'title', 'amb', 'sfx2', 'v4']
    if 'v4' in what: music_winter(); music_festival(); sfx4()
    if 'amb' in what: ambience()
    if 'sfx2' in what: sfx2()
    if 'sfx' in what: sfx()
    if 'city' in what: music_city()
    if 'battle' in what: music_battle()
    if 'title' in what: music_title()
