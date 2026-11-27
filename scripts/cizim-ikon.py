# Uygulama ikonu + açılış ekranı (Pillow). Çalıştır: python scripts/cizim-ikon.py  (npx cap add android sonrası)
from PIL import Image
import os, glob
RES = 'android/app/src/main/res'
BG = (252, 223, 205, 255)
tiles = Image.open('public/assets/kenney/tilemap_packed.png').convert('RGBA')
tile = lambda i: tiles.crop(((i % 10) * 16, (i // 10) * 16, (i % 10) * 16 + 16, (i // 10) * 16 + 16))
coin = Image.open('public/assets/extra/coin.png').convert('RGBA').crop((0, 0, 16, 16))
gem = Image.open('public/assets/extra/gem.png').convert('RGBA').crop((0, 0, 16, 16))

def sahne(saydam=False):
    # 32x32 piksel tuval: ortada oyuncu, sağ üstte altın ve elmas, altta çimenli zemin
    c = Image.new('RGBA', (32, 32), (0, 0, 0, 0) if saydam else BG)
    g = tile(21)  # yüzen platform orta parçası (çimen çizgisi)
    for x in (0, 16): c.alpha_composite(g, (x, 21))
    p = tile(46).resize((16, 16), Image.NEAREST)
    c.alpha_composite(p, (6, 9))
    c.alpha_composite(coin.resize((8, 8), Image.NEAREST), (21, 5))
    c.alpha_composite(gem.resize((8, 8), Image.NEAREST), (21, 13))
    return c

def buyut(img, n): return img.resize((n, n), Image.NEAREST)

dens = {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}
tam = buyut(sahne(), 1024)
on = sahne(saydam=True)
maske = Image.new('L', (1024, 1024), 0)
from PIL import ImageDraw
ImageDraw.Draw(maske).ellipse((0, 0, 1023, 1023), fill=255)
for d, (l, a) in dens.items():
    dr = os.path.join(RES, f'mipmap-{d}')
    tam.resize((l, l), Image.LANCZOS).save(os.path.join(dr, 'ic_launcher.png'))  # 32 px sanat → 1024 (en yakın) → alan ortalamasıyla küçült: bulanık değil, düzgün
    r = tam.copy(); r.putalpha(maske); r.resize((l, l), Image.LANCZOS).save(os.path.join(dr, 'ic_launcher_round.png'))
    f = Image.new('RGBA', (a, a), (0, 0, 0, 0)); s = round(a * 0.62)
    f.alpha_composite(buyut(on, 1024).resize((s, s), Image.LANCZOS), ((a - s) // 2, (a - s) // 2))
    f.save(os.path.join(dr, 'ic_launcher_foreground.png'))
open(os.path.join(RES, 'values/ic_launcher_background.xml'), 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FCDFCD</color>\n</resources>\n')
for f in ['drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml']:
    try: os.remove(os.path.join(RES, f))
    except FileNotFoundError: pass
for f in glob.glob(os.path.join(RES, 'drawable*', 'splash.png')):
    w, h = Image.open(f).size; s = int(min(w, h) * 0.35) // 32 * 32
    sp = Image.new('RGBA', (w, h), BG); sp.alpha_composite(buyut(on, s), ((w - s) // 2, (h - s) // 2)); sp.convert('RGB').save(f)
tam.save('docs/ikon.png')  # 1024 px, piksel sanatı en yakın komşuyla büyütüldü
# Expo varlıkları (expo/assets): ikon, uyarlanabilir ön plan, açılış görseli — hepsi 1024 px
EX = 'expo/assets'
if os.path.isdir(EX):
    tam.convert('RGB').save(os.path.join(EX, 'icon.png'))
    big = buyut(on, 1024)
    f = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); s = 672  # 32 px × 21: tam sayı katı, güvenli bölgeye sığar
    f.alpha_composite(buyut(on, s), ((1024 - s) // 2, (1024 - s) // 2)); f.save(os.path.join(EX, 'adaptive-foreground.png'))
    big.save(os.path.join(EX, 'splash-icon.png'))
    tam.resize((48, 48), Image.LANCZOS).save(os.path.join(EX, 'favicon.png'))
print('ikonlar tamam')
