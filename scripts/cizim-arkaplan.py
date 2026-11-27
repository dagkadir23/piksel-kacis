# Zıpzıp Macera — dünya arka plan katmanları. Çalıştır: python scripts/cizim-arkaplan.py
# Çıktı: public/assets/bg/w{1-6}-{far,mid,near,cloud}.png + sun.png (512x512, yatay döşenir).
# Katmanlar GRİ MASKE olarak çizilir (255 = ana renk, daha koyu gri = aynı tonun ayrıntısı, saydam = boşluk).
# Oyun her katmanı dünya + günün saatine göre renklendirir (Game.js buildBackground → setTint), böylece
# tonlar düz piksel bantlar kalır; yumuşak geçiş/gradyan yoktur. Şekiller 2 px ızgarasında, Kenney tarzı.
import math, os, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'bg')
os.makedirs(OUT, exist_ok=True)

W = H = 512
BASE = {'far': 300, 'mid': 308, 'near': 316}   # silüet zemin çizgisi (doku satırı); altı dolu


def shade(s): return (s, s, s, 255)
def new(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def tile(fn):
    """Nesneyi üç kez (−W, 0, +W) çizer: yatayda kusursuz döşenir."""
    def run(im, *a, **k):
        for ox in (-W, 0, W):
            fn(im, ox, *a, **k)
    return run


def wave(seed, comps):
    """W periyodunda toplam sinüs: comps = [(döngü, genlik), ...]."""
    r = random.Random(seed)
    ph = [r.random() * 6.283 for _ in comps]
    return lambda x: sum(a * math.sin(6.283185 * c * x / W + p) for (c, a), p in zip(comps, ph))


def heightfield(im, base, fn, s=255, step=2, quant=1):
    d = ImageDraw.Draw(im)
    for x in range(0, W, step):
        h = int(round(fn(x) / quant)) * quant
        d.rectangle([x, base - h, x + step - 1, H - 1], fill=shade(s))


@tile
def rect(im, ox, x0, y0, x1, y1, s=255):
    ImageDraw.Draw(im).rectangle([x0 + ox, y0, x1 + ox, y1], fill=shade(s))


@tile
def ell(im, ox, x0, y0, x1, y1, s=255):
    ImageDraw.Draw(im).ellipse([x0 + ox, y0, x1 + ox, y1], fill=shade(s))


@tile
def poly(im, ox, pts, s=255):
    ImageDraw.Draw(im).polygon([(x + ox, y) for x, y in pts], fill=shade(s))


@tile
def clear(im, ox, x0, y0, x1, y1):
    ImageDraw.Draw(im).rectangle([x0 + ox, y0, x1 + ox, y1], fill=(0, 0, 0, 0))


def top_of(im, x):
    """Sütundaki ilk dolu piksel satırı."""
    for y in range(H):
        if im.getpixel((x % W, y))[3]: return y
    return H


def depth_bands(im, base):
    """Zemin çizgisinin çok altında (çukurlarda görünen kısım) düz, biraz koyu bantlar: derinlik hissi."""
    px = im.load()
    for y in range(base + 22, H):
        s = 234 if y < base + 60 else 214
        for x in range(W):
            r, g, b, a = px[x, y]
            if a and r == 255: px[x, y] = shade(s)


def save(im, name):
    im.save(os.path.join(OUT, name))


# ---------- ortak nesneler ----------
def tree(im, x, gy, h, r, s=222):
    """Yuvarlak tepeli ağaç: gövde (koyu) + taç."""
    rect(im, x - 1, gy - h, x, gy, 190)
    ell(im, x - r, gy - h - r, x + r - 1, gy - h + r - 1, s)
    ell(im, x - r + 3, gy - h - r + 3, x - 1, gy - h - 2, 255)  # ışık vuran yan


def bush(im, x, gy, r):
    ell(im, x - r, gy - r, x + r, gy + r // 2, 222)


def crate(im, x, y, n=16):
    rect(im, x, y, x + n - 1, y + n - 1, 214)
    rect(im, x + 2, y + 2, x + n - 3, y + n - 3, 255)
    d = ImageDraw.Draw(im)
    for ox in (-W, 0, W):
        d.line([x + 2 + ox, y + 2, x + n - 3 + ox, y + n - 3], fill=shade(214), width=1)
        d.line([x + n - 3 + ox, y + 2, x + 2 + ox, y + n - 3], fill=shade(214), width=1)


def rocks(im, x, gy, n=3, seed=0):
    """Yuvarlak kaya öbeği (alt sıra geniş, üstte küçük)."""
    r = random.Random(seed + x)
    for k in range(n):
        for j in range(n - k):
            w = r.choice((12, 14, 16)); cx = x + k * 7 + j * 15
            ell(im, cx, gy - (k + 1) * 10 - 4, cx + w, gy - k * 10 + 2, 238 if (j + k) % 2 else 255)
            rect(im, cx + 3, gy - (k + 1) * 10 - 1, cx + 6, gy - (k + 1) * 10, 222)


def gear(im, cx, cy, r, teeth, s=255, hole=True):
    for i in range(teeth):
        a = 6.283185 * i / teeth
        c, sn = math.cos(a), math.sin(a)
        hw = 3.2 if r > 22 else 2.4
        pts = [(cx + c * (r - 2) - sn * hw, cy + sn * (r - 2) + c * hw),
               (cx + c * (r + 5) - sn * (hw - 1), cy + sn * (r + 5) + c * (hw - 1)),
               (cx + c * (r + 5) + sn * (hw - 1), cy + sn * (r + 5) - c * (hw - 1)),
               (cx + c * (r - 2) + sn * hw, cy + sn * (r - 2) - c * hw)]
        poly(im, [(int(px), int(py)) for px, py in pts], s)
    ell(im, cx - r, cy - r, cx + r, cy + r, s)
    ell(im, cx - r + 4, cy - r + 4, cx + r - 4, cy + r - 4, 222)
    if hole: ell(im, cx - r // 3, cy - r // 3, cx + r // 3, cy + r // 3, 255)


def flower(im, x, gy, h, head=3, s=255):
    rect(im, x, gy - h, x + 1, gy, 214)                      # sap
    rect(im, x - 5, gy - h // 2, x - 1, gy - h // 2 + 1, 214)  # yaprak
    for dx, dy in ((-head, 0), (head, 0), (0, -head), (0, head)):
        rect(im, x + dx - 2, gy - h + dy - 2, x + dx + 2, gy - h + dy + 2, s)
    rect(im, x - 2, gy - h - 2, x + 3, gy - h + 3, 190)       # göbek


def peak(im, cx, base, hw, hgt, snow=0.38, s=226):
    """Sivri zirve: gövde koyu, kar başlığı ana renk (en açık)."""
    poly(im, [(cx - hw, base), (cx, base - hgt), (cx + hw, base)], s)
    cap = int(hgt * snow)
    cw = int(hw * snow)
    pts = [(cx - cw, base - hgt + cap)]
    n = 5
    for i in range(n + 1):
        xx = cx - cw + (2 * cw) * i // n
        pts.append((xx, base - hgt + cap + (5 if i % 2 else -2)))
    pts += [(cx + cw, base - hgt + cap), (cx, base - hgt)]
    poly(im, pts, 255)


def spikes(im, base, x0, x1, hmin, hmax, w, seed, s=255):
    r = random.Random(seed)
    x = x0
    while x < x1:
        h = r.randint(hmin, hmax)
        poly(im, [(x, base), (x + w // 2, base - h), (x + w, base)], s)
        x += w - r.randint(0, w // 3)


# ---------- bulut katmanı ----------
def cloud_puff(im, x, y, w, h):
    """Düz tabanlı yumuşak bulut (daire birleşimi, alt kenar kesik)."""
    k = w // 4
    ell(im, x, y + h // 2, x + k * 2, y + h, 255)
    ell(im, x + k, y, x + k * 3, y + h, 255)
    ell(im, x + k * 2, y + h // 3, x + w, y + h, 255)
    clear(im, x - 2, y + h - 1 + 2, x + w + 2, y + h + 4)
    rect(im, x + 2, y + h - 3, x + w - 3, y + h - 2, 232)


def cloud_streak(im, x, y, w):
    rect(im, x, y, x + w, y + 3, 255)
    rect(im, x + 8, y - 2, x + w - 14, y + 1, 255)
    rect(im, x + 14, y + 4, x + w - 4, y + 5, 232)


def cloud_block(im, x, y, w, h):
    """Piksel Diyarı: kare bloklardan bulut."""
    u = 8
    for i in range(w // u):
        hh = u * (1 + (1 if 0 < i < w // u - 1 else 0) + (1 if i == w // u // 2 else 0))
        rect(im, x + i * u, y + h - hh, x + i * u + u - 1, y + h - 1, 255)
    rect(im, x + 2, y + h - 3, x + w - 3, y + h - 2, 232)


def cloud_smoke(im, x, y, w, h):
    """Mekanik Kale: duman gibi üst üste yuvarlaklar."""
    r = random.Random(x)
    for i in range(5):
        rr = r.randint(h // 3, h // 2 + 2)
        ell(im, x + i * w // 5, y + h // 2 - rr + r.randint(-3, 3), x + i * w // 5 + rr * 2, y + h // 2 + rr, 255)
    clear(im, x - 4, y + h + 2, x + w + 30, y + h + 40)


def clouds(world):
    im = new()
    r = random.Random(100 + world)
    n = {1: 7, 2: 8, 3: 5, 4: 6, 5: 6, 6: 7}[world]
    for i in range(n):
        x = (i * W // n + r.randint(-14, 14)) // 2 * 2
        y = (14 + r.randint(0, 90)) // 2 * 2
        if world == 3: cloud_streak(im, x, y, r.randint(70, 110))
        elif world == 4: cloud_smoke(im, x, y, r.randint(64, 96), 26)
        elif world == 5: cloud_streak(im, x, y, r.randint(90, 140))
        elif world == 6: cloud_block(im, x, y, r.choice((48, 64, 80)), 24)
        elif world == 2: cloud_puff(im, x, y, r.randint(36, 56), 18)
        else: cloud_puff(im, x, y, r.randint(48, 80), r.choice((20, 24, 28)))
    return im


# ---------- dünya silüetleri ----------
def far_layer(world):
    im = new(); b = BASE['far']
    if world == 1:      # yumuşak uzak tepeler
        f = wave(11, [(2, 16), (5, 8), (9, 3)])
        heightfield(im, b, lambda x: 40 + f(x), quant=2)
    elif world == 2:    # basamaklı vadi yamaçları + petek deseni
        f = wave(21, [(2, 18), (4, 10), (7, 4)])
        heightfield(im, b, lambda x: 40 + f(x), quant=8)
        d = ImageDraw.Draw(im)
        hexr = 9
        for cy in range(b - 80, b + 30, 14):
            for cx in range(-20, W + 20, 16):
                x = cx + (8 if ((cy - b) // 14) % 2 else 0)
                pts = [(x - 4, cy - 7), (x + 4, cy - 7), (x + 8, cy), (x + 4, cy + 7), (x - 4, cy + 7), (x - 8, cy)]
                for i in range(6):
                    a, c = pts[i], pts[(i + 1) % 6]
                    for ox in (0,):
                        # yalnızca dolu piksellerin üzerine çiz
                        for t in range(9):
                            px_ = int(a[0] + (c[0] - a[0]) * t / 8); py_ = int(a[1] + (c[1] - a[1]) * t / 8)
                            if 0 <= px_ < W and 0 <= py_ < H and im.getpixel((px_, py_))[3] and py_ > top_of(im, px_) + 2:
                                im.putpixel((px_, py_), shade(238))
    elif world == 3:    # düz tepeli mesalar
        r = random.Random(31); x = 0
        while x < W:
            w = r.choice((56, 72, 88)); h = r.choice((46, 58, 70))
            rect(im, x, b - h, x + w - 1, H - 1, 255)
            rect(im, x - 4, b - h, x + w + 3, b - h + 3, 255)      # çıkıntılı üst
            for yy in range(b - h + 12, b, 12): rect(im, x, yy, x + w - 1, yy + 1, 226)   # tabaka çizgisi
            gap = r.choice((24, 40, 56)); rect(im, x + w, b - 14, x + w + gap, H - 1, 255)  # alçak ara
            x += w + gap
        # ara yamaçlar
    elif world == 4:    # kale duvarı + kuleler
        rect(im, 0, b - 34, W - 1, H - 1, 255)
        for x in range(0, W, 14): rect(im, x, b - 42, x + 7, b - 34, 255)              # mazgal
        for x in range(10, W, 14): rect(im, x, b - 30, x + 3, b - 22, 226)             # ok yarığı
        for cx in (60, 190, 320, 440):
            h = 78 if cx in (190, 440) else 62
            rect(im, cx - 14, b - h, cx + 13, H - 1, 255)
            for x in range(cx - 14, cx + 14, 8): rect(im, x, b - h - 8, x + 4, b - h, 255)
            if h == 78:
                poly(im, [(cx - 16, b - h - 8), (cx, b - h - 38), (cx + 16, b - h - 8)], 222)
                rect(im, cx, b - h - 50, cx, b - h - 38, 190); rect(im, cx + 1, b - h - 50, cx + 8, b - h - 45, 214)
            rect(im, cx - 2, b - h + 12, cx + 1, b - h + 24, 214)
    elif world == 5:    # karlı sivri zirveler
        for cx, hw, h in ((40, 60, 120), (140, 52, 96), (250, 70, 138), (360, 54, 100), (460, 64, 118)):
            peak(im, cx, b + 4, hw, h)
        heightfield(im, b, lambda x: 4, s=226)
    else:               # 6: karışık — tepe / zirve / kule / mesa
        f = wave(61, [(3, 10)])
        heightfield(im, b, lambda x: 14 + f(x), quant=2)
        peak(im, 60, b + 4, 44, 88); poly(im, [(140, b), (160, b - 70), (180, b)], 215)
        rect(im, 230, b - 74, 262, H - 1, 255)
        for x in range(230, 263, 8): rect(im, x, b - 82, x + 4, b - 74, 255)
        rect(im, 244, b - 58, 247, b - 46, 214)
        rect(im, 310, b - 54, 380, H - 1, 255); rect(im, 306, b - 54, 384, b - 50, 255)
        for yy in range(b - 40, b, 12): rect(im, 310, yy, 380, yy + 1, 226)
        peak(im, 440, b + 4, 52, 100)
    return im


def mid_layer(world):
    im = new(); b = BASE['mid']
    if world == 1:      # tepeler + ağaçlar
        f = wave(12, [(3, 12), (6, 6), (11, 3)])
        heightfield(im, b, lambda x: 26 + f(x), quant=2)
        r = random.Random(12)
        for i in range(11):
            x = (30 + i * 46 + r.randint(-10, 10)) // 2 * 2
            tree(im, x, top_of(im, x) + 3, r.choice((10, 14, 18)), r.choice((7, 8, 10)))
    elif world == 2:    # çiçek tarlası
        f = wave(22, [(3, 8), (7, 4)])
        heightfield(im, b, lambda x: 18 + f(x), quant=2)
        r = random.Random(22)
        for i in range(16):
            x = (8 + i * 32 + r.randint(-4, 4)) // 2 * 2
            flower(im, x, top_of(im, x) + 3, r.choice((16, 22, 30, 38)), head=r.choice((4, 5)))
    elif world == 3:    # kaya sütunları (hoodoo)
        r = random.Random(32)
        heightfield(im, b, lambda x: 14, quant=2)
        x = 18
        while x < W - 30:
            w = r.choice((14, 18, 22)); h = r.choice((46, 60, 74))
            rect(im, x, b - h, x + w - 1, b, 255)
            rect(im, x - 4, b - h - 6, x + w + 3, b - h + 2, 255)            # şapka
            for yy in range(b - h + 10, b, 10): rect(im, x, yy, x + w - 1, yy + 1, 226)
            x += w + r.choice((26, 40, 58))
    elif world == 4:    # dişliler + borular
        heightfield(im, b, lambda x: 12, quant=2)
        for cx, r_, t in ((70, 34, 12), (190, 22, 9), (300, 30, 11), (410, 26, 10), (480, 16, 7)):
            gear(im, cx, b - 12 if r_ > 25 else b - 6, r_, t)
        for x in (120, 250, 360):
            rect(im, x, b - 54, x + 9, b, 226); rect(im, x - 2, b - 56, x + 11, b - 50, 255)
    elif world == 5:    # sivri kayalar
        heightfield(im, b, lambda x: 10, quant=2)
        spikes(im, b + 4, 0, W, 26, 58, 22, 52, s=238)
        spikes(im, b + 4, 6, W, 20, 36, 14, 53, s=255)
    else:               # 6: basamaklı piksel piramitleri
        r = random.Random(62); x = 0
        while x < W - 40:
            n = r.choice((3, 4, 5)); u = 12
            for i in range(n):
                rect(im, x + i * u, b - (i + 1) * u, x + (2 * n - i) * u - 1, b, 255 if i % 2 == 0 else 238)
            x += 2 * n * u + r.choice((16, 30, 44))
        heightfield(im, b, lambda x: 8, quant=2)
    return im


def near_layer(world):
    im = new(); b = BASE['near']
    if world == 1:      # alçak tümsekler + çalılar
        f = wave(13, [(4, 5), (9, 3)])
        heightfield(im, b, lambda x: 14 + f(x), quant=2)
        r = random.Random(13)
        for i in range(9):
            x = (20 + i * 57 + r.randint(-8, 8)) // 2 * 2
            bush(im, x, top_of(im, x) + 3, r.choice((5, 6, 8)))
        for x in range(4, W, 14): rect(im, x, top_of(im, x) - 3, x, top_of(im, x), 222)
    elif world == 2:    # büyük çiçekler / mantarlar
        f = wave(23, [(5, 4)])
        heightfield(im, b, lambda x: 12 + f(x), quant=2)
        r = random.Random(23)
        for i in range(10):
            x = (14 + i * 50 + r.randint(-6, 6)) // 2 * 2
            gy = top_of(im, x) + 2; h = r.choice((12, 18, 24))
            rect(im, x, gy - h, x + 1, gy, 214)
            ell(im, x - 6, gy - h - 6, x + 7, gy - h + 3, 255)
            clear(im, x - 8, gy - h, x + 9, gy - h + 5)   # çan ağzı
            rect(im, x - 3, gy - h - 2, x - 2, gy - h - 1, 214)
    elif world == 3:    # kasa yığınları
        heightfield(im, b, lambda x: 8, quant=2)
        r = random.Random(33)
        x = 10
        while x < W - 40:
            n = r.choice((1, 2, 3))
            rocks(im, x, b, n, 33)
            x += n * 16 + r.choice((30, 50, 70))
    elif world == 4:    # surlar + borular
        heightfield(im, b, lambda x: 10, quant=2)
        for x in range(0, W, 16): rect(im, x, b - 18, x + 9, b - 10, 255)
        for x in (60, 200, 330, 450):
            rect(im, x, b - 40, x + 11, b, 226); rect(im, x - 2, b - 42, x + 13, b - 36, 255)
            rect(im, x + 3, b - 52, x + 8, b - 42, 226)
    elif world == 5:    # küçük dikenler ve kaya
        heightfield(im, b, lambda x: 8, quant=2)
        spikes(im, b + 2, 0, W, 10, 22, 10, 54, s=255)
        for x in (50, 170, 300, 420): ell(im, x, b - 14, x + 22, b + 4, 226)
    else:               # 6: çimen + kaya karışık
        f = wave(63, [(5, 4)])
        heightfield(im, b, lambda x: 12 + f(x), quant=2)
        for x in (40, 210, 380): rocks(im, x, b - 8, 2, 63)
        for x in range(10, W, 18): rect(im, x, top_of(im, x) - 3, x, top_of(im, x), 222)
    return im


def sun():
    im = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 47, 47], fill=shade(236))
    d.ellipse([6, 6, 41, 41], fill=shade(255))
    return im


for w in range(1, 7):
    f = far_layer(w); depth_bands(f, BASE['far']); save(f, f'w{w}-far.png')
    m = mid_layer(w); depth_bands(m, BASE['mid']); save(m, f'w{w}-mid.png')
    n = near_layer(w); depth_bands(n, BASE['near']); save(n, f'w{w}-near.png')
    save(clouds(w), f'w{w}-cloud.png')
save(sun(), 'sun.png')
print('bg katmanları yazıldı:', OUT)
