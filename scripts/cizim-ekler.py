# Zıpzıp Macera — ek çizimler (Kenney paletiyle). Çalıştır: python scripts/cizim-ekler.py
import json, os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'extra')
os.makedirs(OUT, exist_ok=True)

PAL = {
  '.': None,
  'K': (0xFC, 0xDF, 0xCD), 'W': (0xFF, 0xEF, 0xE3), 'G': (0xB6, 0xD5, 0x3C), 'g': (0x88, 0xAB, 0x14),
  'B': (0xD9, 0xA4, 0x82), 'b': (0xCB, 0x81, 0x5E), 'Y': (0xFF, 0xBD, 0x20), 'O': (0xFC, 0x68, 0x3B),
  'R': (0xDC, 0x34, 0x39), 'P': (0xFF, 0x98, 0x79), 'C': (0x2C, 0xC5, 0xF6), 'D': (0x01, 0x97, 0xC6),
  'N': (0x43, 0x4A, 0x5F),
}
def rgba(k):
    c = PAL[k]
    return (0, 0, 0, 0) if c is None else (*c, 255)

def art(rows, w=16, h=16):
    assert len(rows) <= h, ('çok satır', len(rows))
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        assert len(r) == w, ('genişlik', len(r), r)
        for x, ch in enumerate(r):
            im.putpixel((x, y), rgba(ch))
    return im

def blank(w=16, h=16): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def px(im, x, y, k):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), rgba(k))
def rect(im, x0, y0, x1, y1, k):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): px(im, x, y, k)
def sheet(frames):
    w, h = frames[0].size
    s = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames): s.paste(f, (i * w, 0))
    return s
def outline(im, k='N'):
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            if im.getpixel((x, y))[3] == 0:
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    nx, ny = x+dx, y+dy
                    if 0 <= nx < im.width and 0 <= ny < im.height and im.getpixel((nx, ny))[3]:
                        px(out, x, y, k); break
    return out

man = {'spritesheets': [], 'images': []}
def save_sheet(key, frames, fps=0, note=None):
    s = sheet(frames); s.save(os.path.join(OUT, key + '.png'))
    e = {'key': key, 'file': key + '.png', 'frameWidth': frames[0].width, 'frameHeight': frames[0].height, 'frames': len(frames), 'fps': fps}
    if note: e['note'] = note
    man['spritesheets'].append(e)
def save_img(key, im):
    im.save(os.path.join(OUT, key + '.png')); man['images'].append({'key': key, 'file': key + '.png'})

# ---- altın (4 kare dönme)
def coin_frame(w):
    im = blank(); cx = 8
    x0, x1 = cx - w // 2, cx + w // 2 - 1
    d = ImageDraw.Draw(im)
    d.ellipse([x0, 1, x1, 14], fill=rgba('O'))
    if w >= 6:
        d.ellipse([x0 + 1, 2, x1 - 1, 13], fill=rgba('Y'))
        px(im, x0 + 2, 4, 'W'); px(im, x0 + 2, 5, 'W')
        if w >= 12: rect(im, 7, 5, 8, 10, 'O')
    else:
        rect(im, 7, 2, 8, 13, 'Y')
    return im
save_sheet('coin', [coin_frame(w) for w in (12, 8, 4, 8)], 8)

# ---- elmas (4 kare parıltı)
def gem_frame(i):
    im = blank()
    rows = [(2, 4, 11), (3, 3, 12), (4, 2, 13), (5, 1, 14), (6, 1, 14), (7, 2, 13), (8, 3, 12), (9, 4, 11), (10, 5, 10), (11, 6, 9), (12, 7, 8), (13, 7, 8)]
    for y, a, b in rows:
        for x in range(a, b + 1):
            k = 'C' if x < 8 else 'D'
            if y >= 5 and y < 7 and x in (a, b): k = 'D' if x > 8 else 'C'
            px(im, x, y, k)
    for x in range(1, 15): px(im, x, 5, 'W' if x < 8 else 'C')  # kemer çizgisi
    px(im, 4, 3, 'W'); px(im, 5, 3, 'W'); px(im, 3, 4, 'W')
    sp = {1: (12, 2), 2: (2, 9), 3: (12, 10)}.get(i)
    if sp:
        x, y = sp
        for dx, dy in ((0,0),(1,0),(-1,0),(0,1),(0,-1)): px(im, x+dx, y+dy, 'W')
    return im
save_sheet('gem', [gem_frame(i) for i in range(4)], 6)

# ---- diken
sp = blank()
for i in range(4):
    for k in range(10):
        y = 6 + k
        cols = (4*i+1, 4*i+2) if k < 4 else (4*i, 4*i+1, 4*i+2, 4*i+3)
        for x in cols: px(sp, x, y, 'P' if x == cols[0] else 'R')
for x in range(16): px(sp, x, 15, 'R')
save_img('spike', sp)

# ---- buton (yukarı / basılı)
def button(pressed):
    im = blank()
    rect(im, 1, 12, 14, 15, 'B'); rect(im, 1, 15, 14, 15, 'b')
    top = 11 if pressed else 8
    rect(im, 3, top, 12, 11, 'R'); rect(im, 3, top, 12, top, 'P')
    rect(im, 2, 11, 13, 11, 'R') if not pressed else None
    return im
save_sheet('button', [button(False), button(True)], 0, 'kare0 yukarı, kare1 basılı')

# ---- kapı: 6 kare (0-2 kapalı üst/orta/alt, 3-5 açık üst/orta/alt)
def door_part(kind, opened):
    im = blank()
    if opened:
        rect(im, 0, 0, 1, 15, 'N'); rect(im, 14, 0, 15, 15, 'N')
        if kind == 'top': rect(im, 0, 0, 15, 2, 'N')
        if kind == 'bottom': rect(im, 0, 14, 15, 15, 'N')
        return im
    rect(im, 0, 0, 15, 15, 'N')
    for x in (3, 7, 11): rect(im, x, 0, x + 1, 15, 'O')
    if kind == 'top':
        rect(im, 0, 0, 15, 1, 'R')
    if kind == 'mid':
        rect(im, 5, 5, 10, 10, 'Y'); rect(im, 7, 7, 8, 9, 'N')
    if kind == 'bottom':
        rect(im, 0, 14, 15, 15, 'R')
    return im
save_sheet('door', [door_part(k, o) for o in (False, True) for k in ('top', 'mid', 'bottom')], 0,
           'kare 0-2 kapalı (üst,orta,alt), 3-5 açık; door.h karo kadar dikey: üst + orta*(h-2) + alt')

# ---- bayraklar
def flag_frame(i, c1, c2, pole='B'):
    im = blank()
    rect(im, 3, 0, 4, 15, pole); rect(im, 2, 14, 5, 15, 'b')
    wave = [0, 1, 0, -1][i % 4]
    for r in range(7):
        ln = 9 - r if r < 4 else 6 + (r - 4) * 0 - (r - 4)
        ln = max(3, 10 - abs(r - 3) * 2)
        for x in range(ln):
            yy = 1 + r + (wave if x > 4 else 0)
            px(im, 5 + x, yy, c1 if r < 4 else c2)
    return im
save_sheet('flag', [flag_frame(i, 'Y', 'O') for i in (0, 1, 2, 3)][:2], 4)
save_sheet('checkpoint', [flag_frame(0, 'W', 'P', 'b'), flag_frame(1, 'G', 'g')], 0, 'kare0 pasif, kare1 aktif')

# ---- yay
def spring(ext):
    im = blank()
    rect(im, 2, 14, 13, 15, 'b')
    top = 3 if ext else 8
    rect(im, 1, top, 14, top + 2, 'R'); rect(im, 1, top, 14, top, 'P')
    ys = list(range(top + 3, 14))
    for n, y in enumerate(ys):
        if (n // 1) % 2 == 0: rect(im, 3, y, 12, y, 'N')
        else: rect(im, 4, y, 11, y, 'N'); px(im, 3, y, 'N') if False else None
    return im
save_sheet('spring', [spring(False), spring(True)], 0, 'kare0 normal, kare1 gerilmiş (zıplatırken)')

# ---- kırılabilir kutu
cr = blank()
rect(cr, 0, 0, 15, 15, 'B'); rect(cr, 0, 0, 15, 1, 'b'); rect(cr, 0, 14, 15, 15, 'b'); rect(cr, 0, 0, 1, 15, 'b'); rect(cr, 14, 0, 15, 15, 'b')
for i in range(2, 14):
    px(cr, i, i, 'b'); px(cr, 15 - i, i, 'b')
rect(cr, 6, 6, 9, 9, 'B')
save_img('crate', cr)

# ---- kalp
save_img('heart', art([
  '................', '................', '..RRRR....RRRR..', '.RPPRRR..RRRRRR.', '.RPRRRRRRRRRRRR.', '.RRRRRRRRRRRRRR.',
  '.RRRRRRRRRRRRRR.', '..RRRRRRRRRRRR..', '...RRRRRRRRRR...', '....RRRRRRRR....', '.....RRRRRR.....', '......RRRR......', '.......RR.......']))

# ---- düşen platform / hareketli platform (16x16 karenin üst 6 satırı)
def plat(kind, part):
    im = blank()
    if kind == 'faller':
        rect(im, 0, 0, 15, 1, 'G'); rect(im, 0, 2, 15, 5, 'B')
        for x in (3, 4): px(im, x, 3, 'b')
        for x in (9, 10, 11): px(im, x, 4, 'b')
        px(im, 6, 5, 'b'); px(im, 13, 5, 'b')
        for x in range(0, 16, 3): px(im, x, 6, 'B')
    else:
        rect(im, 0, 0, 15, 1, 'C'); rect(im, 0, 2, 15, 5, 'D')
        rect(im, 0, 0, 15, 0, 'W')
        if part == 'L': rect(im, 0, 0, 0, 5, 'N'); px(im, 2, 3, 'W')
        if part == 'R': rect(im, 15, 0, 15, 5, 'N'); px(im, 13, 3, 'W')
        if part == 'M': px(im, 8, 3, 'N')
    return im
save_img('faller', plat('faller', None))
save_sheet('mover', [plat('mover', p) for p in 'LMR'], 0, 'kare0 sol, kare1 orta, kare2 sağ; karenin üst 6 px dolu, üstü hizala')

# ---- kovalayan canavar 32x32, 4 kare
PUR, PURD, PURL = (0x7B, 0x4A, 0xA8, 255), (0x57, 0x33, 0x80, 255), (0x9C, 0x6B, 0xC9, 255)
def chaser(i):
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    bob = (0, 1, 0, 1)[i]
    # bacaklar
    L = ((6, 24), (20, 24)) if i % 2 == 0 else ((8, 24), (18, 24))
    for lx, ly in L:
        d.rectangle([lx, ly + bob, lx + 5, 30], fill=PURD)
        d.rectangle([lx - 1, 29, lx + 6, 30], fill=PURD)
    # gövde
    d.ellipse([2, 5 + bob, 29, 28 + bob], fill=PUR)
    d.ellipse([4, 7 + bob, 20, 20 + bob], fill=PURL)
    d.pieslice([2, 5 + bob, 29, 28 + bob], 20, 160, fill=PURD)
    d.ellipse([2, 3 + bob, 29, 24 + bob], fill=PUR)
    d.ellipse([5, 5 + bob, 17, 13 + bob], fill=PURL)
    # kırmızı dikenler
    for sx in (7, 13, 19, 25):
        d.polygon([(sx - 3, 8 + bob), (sx, 0 + bob + (i % 2)), (sx + 3, 8 + bob)], fill=rgba('R'))
    # gözler
    for ex in (8, 18):
        d.rectangle([ex, 9 + bob, ex + 6, 15 + bob], fill=rgba('W'))
        d.rectangle([ex + 3 if ex < 10 else ex + 2, 11 + bob, ex + 5 if ex < 10 else ex + 4, 14 + bob], fill=rgba('N'))
    # kızgın kaşlar
    for k in range(7):
        d.point((8 + k, 8 + bob + (k // 3)), fill=rgba('N')); d.point((24 - k, 8 + bob + (k // 3)), fill=rgba('N'))
    # ağız + dişler
    d.rectangle([7, 19 + bob, 24, 24 + bob], fill=rgba('N'))
    for tx in (8, 12, 16, 20):
        d.polygon([(tx, 19 + bob), (tx + 3, 19 + bob), (tx + 1, 22 + bob)], fill=rgba('W'))
    d.rectangle([11, 23 + bob, 20, 24 + bob], fill=rgba('R'))
    return im
save_sheet('chaser', [chaser(i) for i in range(4)], 6, '32x32 kovalayan canavar')

# ---- oyuncu varyantları (Kenney karoları 40,41,42,45,46)
tm = Image.open(os.path.join(ROOT, 'public', 'assets', 'kenney', 'tilemap_packed.png')).convert('RGBA')
def tile(n): return tm.crop(((n % 10) * 16, (n // 10) * 16, (n % 10) * 16 + 16, (n // 10) * 16 + 16))
PL = [tile(n) for n in (40, 41, 42, 45, 46)]
LIGHT, DARK = (0x2C, 0xC5, 0xF6), (0x01, 0x97, 0xC6)
VAR = {'blue': None, 'green': ((0x6C, 0xC8, 0x44), (0x3E, 0x93, 0x2A)), 'red': ((0xEF, 0x4D, 0x7A), (0xB0, 0x22, 0x55)),
       'yellow': ((0xFF, 0xD2, 0x3C), (0xD9, 0xA0, 0x00)), 'purple': ((0xA7, 0x6C, 0xDE), (0x72, 0x40, 0xA8))}
for name, cols in VAR.items():
    fr = []
    for t in PL:
        t = t.copy()
        if cols:
            for y in range(16):
                for x in range(16):
                    p = t.getpixel((x, y))
                    if p[:3] == LIGHT: t.putpixel((x, y), (*cols[0], p[3]))
                    elif p[:3] == DARK: t.putpixel((x, y), (*cols[1], p[3]))
        fr.append(t)
    save_sheet('player-' + name, fr, 0, 'kareler: 0 dur(40), 1 koş(41), 2 koş(42), 3 zıpla(45), 4 düş(46)')

# ---- sandık
def chest(opened):
    im = blank()
    rect(im, 1, 8, 14, 15, 'B'); rect(im, 1, 8, 14, 8, 'b'); rect(im, 1, 15, 14, 15, 'b')
    rect(im, 1, 8, 1, 15, 'b'); rect(im, 14, 8, 14, 15, 'b')
    rect(im, 7, 10, 8, 12, 'Y')
    if opened:
        rect(im, 2, 6, 13, 7, 'Y'); rect(im, 3, 5, 12, 5, 'Y')
        rect(im, 1, 2, 14, 4, 'B'); rect(im, 1, 2, 14, 2, 'b'); rect(im, 1, 2, 1, 4, 'b'); rect(im, 14, 2, 14, 4, 'b')
    else:
        rect(im, 1, 3, 14, 7, 'B'); rect(im, 1, 3, 14, 3, 'b'); rect(im, 1, 3, 1, 7, 'b'); rect(im, 14, 3, 14, 7, 'b')
        rect(im, 7, 5, 8, 7, 'Y'); px(im, 7, 4, 'Y'); px(im, 8, 4, 'Y')
        rect(im, 3, 3, 4, 7, 'b'); rect(im, 11, 3, 12, 7, 'b')
    return im
save_sheet('chest', [chest(False), chest(True)], 0, 'kare0 kapalı, kare1 açık')

# ---- UI ikonları (16x16; açık dolgu + lacivert kontur)
def ic(fn):
    im = blank(); fn(im); return outline(im)
def poly(im, pts, k):
    ImageDraw.Draw(im).polygon(pts, fill=rgba(k))
def icon_coin(im): im.paste(coin_frame(12), (0, 0)); 
def icon_gem(im): im.paste(gem_frame(0), (0, 0))
def icon_heart(im):
    im.paste(art(['']*0 + ['................']*2 + ['..RRRR....RRRR..', '.RPPRRR..RRRRRR.', '.RPRRRRRRRRRRRR.', '.RRRRRRRRRRRRRR.', '.RRRRRRRRRRRRRR.', '..RRRRRRRRRRRR..', '...RRRRRRRRRR...', '....RRRRRRRR....', '.....RRRRRR.....', '......RRRR......', '.......RR.......']), (0, 0))
def icon_lock(im):
    rect(im, 5, 2, 10, 3, 'W'); rect(im, 4, 3, 5, 7, 'W'); rect(im, 10, 3, 11, 7, 'W')
    rect(im, 2, 7, 13, 13, 'Y'); rect(im, 7, 9, 8, 11, 'N')
def icon_star(im):
    pts = [(8, 0), (10, 5), (15, 5), (11, 9), (13, 14), (8, 11), (3, 14), (5, 9), (1, 5), (6, 5)]
    poly(im, pts, 'Y'); px(im, 7, 4, 'W'); px(im, 7, 5, 'W')
def icon_pause(im): rect(im, 3, 2, 6, 13, 'W'); rect(im, 9, 2, 12, 13, 'W')
def icon_left(im):
    poly(im, [(2, 8), (8, 2), (8, 6), (14, 6), (14, 10), (8, 10), (8, 14)], 'W')
def icon_right(im):
    poly(im, [(13, 8), (7, 2), (7, 6), (1, 6), (1, 10), (7, 10), (7, 14)], 'W')
def icon_jump(im):
    poly(im, [(8, 1), (14, 8), (10, 8), (10, 14), (6, 14), (6, 8), (2, 8)], 'W')
def icon_fire(im):
    poly(im, [(8, 0), (11, 5), (13, 8), (13, 11), (11, 14), (5, 14), (3, 11), (3, 8), (5, 5), (6, 7)], 'O')
    poly(im, [(8, 6), (10, 9), (10, 12), (8, 13), (6, 12), (6, 9)], 'Y')
def icon_sound(im):
    rect(im, 1, 6, 3, 9, 'W'); poly(im, [(4, 6), (8, 2), (8, 13), (4, 9)], 'W')
    for x, a, b in ((10, 5, 10), (12, 3, 12)): rect(im, x, a, x, b, 'W')
def icon_quest(im):
    rect(im, 3, 1, 12, 14, 'W'); rect(im, 5, 4, 10, 4, 'N'); rect(im, 5, 7, 10, 7, 'N'); rect(im, 5, 10, 8, 10, 'N')
    px(im, 11, 11, 'G'); px(im, 10, 12, 'G')
def icon_shop(im):
    rect(im, 2, 3, 13, 6, 'R'); rect(im, 4, 3, 5, 6, 'W'); rect(im, 8, 3, 9, 6, 'W'); rect(im, 12, 3, 13, 6, 'W')
    rect(im, 3, 7, 12, 14, 'B'); rect(im, 6, 9, 9, 14, 'b')
def icon_gift(im):
    rect(im, 2, 6, 13, 14, 'R'); rect(im, 1, 4, 14, 7, 'P'); rect(im, 7, 4, 8, 14, 'Y')
    poly(im, [(7, 4), (3, 1), (5, 0), (7, 3)], 'Y'); poly(im, [(8, 4), (12, 1), (10, 0), (8, 3)], 'Y')
def icon_key(im):
    ImageDraw.Draw(im).ellipse([1, 2, 7, 8], fill=rgba('Y')); rect(im, 4, 4, 4, 5, 'N') if False else None
    rect(im, 7, 5, 14, 6, 'Y'); rect(im, 11, 7, 12, 9, 'Y'); rect(im, 14, 7, 14, 10, 'Y')
def icon_trophy(im):
    rect(im, 4, 1, 11, 7, 'Y'); rect(im, 5, 8, 10, 9, 'Y'); rect(im, 7, 10, 8, 12, 'Y'); rect(im, 4, 13, 11, 14, 'O')
    rect(im, 2, 2, 3, 5, 'O'); rect(im, 12, 2, 13, 5, 'O'); px(im, 5, 3, 'W'); px(im, 5, 4, 'W')
for k, f in (('coin', icon_coin), ('gem', icon_gem), ('heart', icon_heart), ('lock', icon_lock), ('star', icon_star), ('pause', icon_pause),
             ('left', icon_left), ('right', icon_right), ('jump', icon_jump), ('fire', icon_fire), ('sound', icon_sound), ('quest', icon_quest),
             ('shop', icon_shop), ('gift', icon_gift), ('key', icon_key), ('trophy', icon_trophy)):
    save_img('icon-' + k, ic(f))

with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(man, f, ensure_ascii=False, indent=2)

# ---- önizleme (6x), Kenney karolarıyla yan yana
S = 6
items = []
for e in man['spritesheets']: items.append(Image.open(os.path.join(OUT, e['file'])).convert('RGBA'))
for e in man['images']: items.append(Image.open(os.path.join(OUT, e['file'])).convert('RGBA'))
W = 1000; bg = (0xFC, 0xDF, 0xCD, 255)
canvas = Image.new('RGBA', (W, 1500), bg)
x = y = 6; rowh = 0
def put(im, x, y):
    big = im.resize((im.width * S, im.height * S), Image.NEAREST); canvas.alpha_composite(big, (x, y)); return big.size
# Kenney karoları (referans)
for n in (40, 41, 55, 51, 53, 30, 32, 38, 20, 44):
    w, h = put(tile(n), x, y); x += w + 6; rowh = max(rowh, h)
x = 6; y += rowh + 20; rowh = 0
for im in items:
    if x + im.width * S > W: x = 6; y += rowh + 10; rowh = 0
    w, h = put(im, x, y); x += w + 10; rowh = max(rowh, h)
canvas.crop((0, 0, W, y + rowh + 6)).convert('RGB').save(os.path.join(ROOT, 'docs', 'ek-onizleme.png'))
print('tamam', len(man['spritesheets']), 'sheet', len(man['images']), 'image')
