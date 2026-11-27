# Seviye ASCII önizleme PNG'leri: python scripts/seviye-onizle.py  → docs/seviye-onizleme/level-NNN.png (karo = 4 px)
import json, os, glob
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'seviye-onizleme'); os.makedirs(OUT, exist_ok=True)
Z = 4
COL = {'.': (0xFC, 0xDF, 0xCD), '#': (0x88, 0xAB, 0x14), '=': (0x6B, 0x4A, 0x2E), '^': (0x20, 0x20, 0x20), 'P': (0x00, 0x00, 0xFF),
       'E': (0xFF, 0x00, 0xFF), 'K': (0x00, 0xA0, 0x60), 'c': (0xFF, 0xBD, 0x20), 'd': (0x00, 0xE0, 0xFF), 'h': (0xFF, 0x60, 0x90),
       'g': (0xDC, 0x34, 0x39), 'b': (0xFF, 0x80, 0x00), 'f': (0x90, 0x30, 0xC0), 's': (0x00, 0x80, 0x00), 'x': (0xB0, 0x70, 0x40),
       't': (0xC8, 0xE0, 0x80), 'm': (0xE8, 0xC8, 0xB8), 'r': (0xE8, 0xC8, 0xB8), 'v': (0xE8, 0xC8, 0xB8), 'n': (0xE8, 0xC8, 0xB8)}
OBJ = {'mover': (0x00, 0x60, 0xD0), 'faller': (0xA0, 0x60, 0x20), 'button': (0xFF, 0x00, 0x00), 'door': (0x30, 0x30, 0x80), 'sign': (0xFF, 0xFF, 0xFF)}
for f in sorted(glob.glob(os.path.join(ROOT, 'src', 'levels', 'level-*.json'))):
    L = json.load(open(f, encoding='utf-8')); g = L['grid']; w = len(g[0])
    im = Image.new('RGB', (w * Z, 17 * Z), COL['.'])
    def put(x, y, c, ww=1, hh=1):
        for dy in range(hh * Z):
            for dx in range(ww * Z):
                X, Y = x * Z + dx, y * Z + dy
                if 0 <= X < im.width and 0 <= Y < im.height: im.putpixel((X, Y), c)
    for y, r in enumerate(g):
        for x, ch in enumerate(r):
            if ch != '.': put(x, y, COL.get(ch, (255, 0, 0)))
    for o in L.get('objects', []):
        t = o['type']
        if t == 'mover':
            for (px, py) in o['path']: put(px, py, OBJ['mover'], o.get('w', 1), 1)
        elif t == 'faller': put(o['x'], o['y'], OBJ['faller'], o.get('w', 1), 1)
        elif t == 'door': put(o['x'], o['y'], OBJ['door'], 1, o['h'])
        elif t in ('button', 'sign'): put(o['x'], o['y'], OBJ[t])
    im.save(os.path.join(OUT, os.path.basename(f).replace('.json', '.png')))
print('önizleme tamam')
