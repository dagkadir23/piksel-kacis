# Zıpzıp Macera — yeni karakterler. Çalıştır: python scripts/cizim-karakter.py
# Mevcut oyuncu sprite'ı (player-blue) ile AYNI düzen: 5 kare 16x16 (0 dur, 1 koş/zıpla, 2 dur, 3 silahsız dur, 4 silahsız adım).
# Yöntem: mavi sprite'ın gövdesi karakter paletine boyanır, baş bölgesi (kulak/yüz) karaktere özel çizilir,
# silah (kare 0-2) ve ayaklar korunur. Çıktı: public/assets/extra/player-<id>.png + manifest.json girdisi.
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'extra')
tm = Image.open(os.path.join(ROOT, 'public', 'assets', 'kenney', 'tilemap_packed.png')).convert('RGBA')
def tile(n): return tm.crop(((n % 10) * 16, (n // 10) * 16, (n % 10) * 16 + 16, (n // 10) * 16 + 16))
BASE = [tile(n) for n in (40, 41, 42, 45, 46)]
LIGHT, DARK = (0x2C, 0xC5, 0xF6), (0x01, 0x97, 0xC6)
N = (0x43, 0x4A, 0x5F); CREAM = (0xFF, 0xEF, 0xE3); RED = (0xDC, 0x34, 0x39); GOLD = (0xFF, 0xBD, 0x20); PINK = (0xFF, 0x98, 0x79)

# Baş bölgesi: kare 0 koordinatında, 10 satır (0..9) x 12 sütun (0..11). a/d = gövde açık/koyu, n = göz, w = krem, x/y/z = karaktere özel.
KARAKTERLER = {
  'tilki': dict(a=(0xF2, 0x8C, 0x38), d=(0xC2, 0x5E, 0x1C), x=CREAM, y=N, belly='x', head=[
    '............',
    '....y...y...',
    '...aa..aa...',
    '...aaa.aaa..',
    '...adaaada..',
    '....aaaaaaa.',
    '....aaaaaaaa',
    '....aaanaaan',
    '....xxxnaxxn',
    '....xxxxyyxa',
  ], tail=None),
  'kedi': dict(a=(0xA9, 0xB1, 0xC0), d=(0x7B, 0x84, 0x98), x=PINK, y=CREAM, belly='y', head=[
    '............',
    '............',
    '............',
    '...d.d..d.d.',
    '...ddaaadd..',
    '....aaaaaaa.',
    '....adadadaa',
    '....aaanaaan',
    '....yyanayyn',
    '....aaaxxxya',
  ], tail=None),
  'kurbaga': dict(a=(0x7E, 0xD0, 0x4A), d=(0x4A, 0x9A, 0x2C), x=(0xDC, 0xF0, 0xA2), y=N, belly='x', head=[
    '............',
    '............',
    '...wwy.wwy..',
    '...wwy.wwy..',
    '...aaaaaaaa.',
    '....aaaaaaaa',
    '....aaaaaaaa',
    '....aaaaaaaa',
    '....aaaaaaaa',
    '....ddddddda',
  ], tail=None, wcol=(0xFF, 0xFF, 0xFF)),
  'robot': dict(a=(0xC3, 0xCD, 0xD8), d=(0x8A, 0x97, 0xA8), x=(0x2C, 0xC5, 0xF6), y=RED, belly='d', head=[
    '............',
    '.......y....',
    '.......d....',
    '.......d....',
    '....aaaaaaa.',
    '....aaaaaaaa',
    '....dxxxxxxd',
    '....dxnxxxnd',
    '....aaaaaaaa',
    '....ddddddda',
  ], tail=None),
  'ninja': dict(a=(0x4C, 0x55, 0x6B), d=(0x2E, 0x34, 0x45), x=RED, y=(0xFC, 0xC9, 0x9E), belly='d', head=[
    '............',
    '............',
    '............',
    '............',
    '....aaaaaaa.',
    '..xxxxxxxxxx',
    '.x..yyyyyyyy',
    '....ynyyynyy',
    '....aaaaaaaa',
    '....dddddada',
  ], tail=None),
  'astronot': dict(a=(0xF4, 0xF1, 0xEE), d=(0xB5, 0xBE, 0xCB), x=(0x2A, 0x5F, 0x9E), y=(0x8F, 0xD3, 0xF2), o=(0xFC, 0x68, 0x3B), belly='o', head=[
    '............',
    '.......o....',
    '.......d....',
    '....aaaaaaa.',
    '...aaaaaaaaa',
    '...adxxxxxxd',
    '...adxyxxxxd',
    '...adxxxxxxd',
    '...aaddddddd',
    '....aaaaaaaa',
  ], tail=None),
  'ejderha': dict(a=(0x2F, 0xB5, 0x8F), d=(0x1F, 0x82, 0x66), x=(0xF6, 0xD3, 0x6B), y=GOLD, belly='x', head=[
    '............',
    '............',
    '...y....y...',
    '...yy..yy...',
    '...ddaaadd..',
    '....aaaaaaa.',
    '....aaaaaaaa',
    '....aaanaaan',
    '....aaaaaaaa',
    '....aaannnxa',
  ], tail=None),
  'sovalye': dict(a=(0xD2, 0xD8, 0xE0), d=(0x8E, 0x99, 0xA9), x=RED, y=GOLD, belly='y', head=[
    '............',
    '.....xx.....',
    '....xxxx....',
    '....xxxxx...',
    '....aaaaaaa.',
    '....aaaaaaaa',
    '....dddddddd',
    '....daaadaad',
    '....aaaaaaaa',
    '....ddddddda',
  ], tail=None),
}

def px(im, x, y, c):
    if 0 <= x < 16 and 0 <= y < 16: im.putpixel((x, y), (*c, 255))

def kare(cfg, fi):
    im = BASE[fi].copy()
    hs = -2 if fi in (1, 4) else 0
    armed = fi < 3
    # gövdeyi boya (silah rengi korunur: açık/koyu mavi dışı pikseller değişmez)
    for y in range(16):
        for x in range(16):
            p = im.getpixel((x, y))
            if p[:3] == LIGHT: im.putpixel((x, y), (*cfg['a'], p[3]))
            elif p[:3] == DARK: im.putpixel((x, y), (*cfg['d'], p[3]))
    # baş bölgesini temizle (silah namlusu sağ sütunlarda kalır)
    for y in range(0, 10 + hs):
        for x in range(0, 12):
            im.putpixel((x, y), (0, 0, 0, 0))
    cols = {'a': cfg['a'], 'd': cfg['d'], 'n': N, 'w': cfg.get('wcol', CREAM), 'x': cfg.get('x'), 'y': cfg.get('y'), 'o': cfg.get('o')}
    for r, row in enumerate(cfg['head']):
        for c, ch in enumerate(row):
            if ch != '.' and cols.get(ch): px(im, c, r + hs, cols[ch])
    # karın yaması (yalnızca silahsız kareler)
    if not armed and cfg.get('belly'):
        by = (12, 13) if fi == 3 else (10, 11)
        bc = cols[cfg['belly']]
        for y in by:
            for x in (6, 7, 8): px(im, x, y, bc)
    # kuyruk ucu (sol taraftaki gövde çıkıntısı)
    if cfg.get('tail'):
        tc = cols[cfg['tail'][0]]
        ty = {0: 12, 1: 10, 2: 11, 3: 12, 4: 10}[fi]
        for dx in (1, 2): px(im, dx, ty, tc)
        px(im, 0, ty, tc)
    return im

def main():
    man_yol = os.path.join(OUT, 'manifest.json')
    man = json.load(open(man_yol, encoding='utf-8'))
    mevcut = {s['key'] for s in man['spritesheets']}
    for ad, cfg in KARAKTERLER.items():
        sheet = Image.new('RGBA', (80, 16), (0, 0, 0, 0))
        for i in range(5): sheet.paste(kare(cfg, i), (i * 16, 0))
        sheet.save(os.path.join(OUT, f'player-{ad}.png'))
        if f'player-{ad}' not in mevcut:
            man['spritesheets'].append({'key': f'player-{ad}', 'file': f'player-{ad}.png', 'frameWidth': 16, 'frameHeight': 16, 'frames': 5, 'fps': 0,
                                         'note': 'kareler: 0 dur, 1 koş, 2 koş, 3 zıpla, 4 düş (player-blue ile aynı düzen)'})
    json.dump(man, open(man_yol, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    # önizleme (geçici): tüm karakterler yan yana, 8x
    names = ['blue'] + list(KARAKTERLER)
    prev = Image.new('RGBA', (80 * 4, 16 * len(names) * 1), (252, 223, 205, 255))
    for j, n in enumerate(names):
        s = Image.open(os.path.join(OUT, f'player-{n}.png')).convert('RGBA')
        prev.alpha_composite(s, (0, j * 16))
    prev = prev.crop((0, 0, 80, 16 * len(names))).resize((80 * 8, 16 * len(names) * 8), Image.NEAREST)
    prev.save(os.environ.get('PREVIEW', os.path.join(ROOT, 'docs', 'para-onizleme', 'karakterler.png')))

if __name__ == '__main__': main()
