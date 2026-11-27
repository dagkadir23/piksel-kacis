import Phaser from 'phaser';
import { C, H, temel, yazi, dugme, baslik, ikon, kaydir, engel, cubuk, odulSatir, dunyaPos, ucus, sayi } from './ortak.js';
import { BASARIMLAR, durum, kontrol, odulAl } from '../meta/basarim.js';
import { odulMetni } from '../meta/ekonomi.js';

export class Achievements extends Phaser.Scene {
  constructor() { super('Achievements'); }
  create() {
    const W = temel(this);
    this.W = W;
    kontrol();
    baslik(this, W, 'Başarımlar', { anahtar: true });
    this.k = kaydir(this, 0, 40, W, H - 40);
    this.ciz();
  }
  ciz() {
    const W = this.W, c = this.k.c;
    c.removeAll(true);
    const liste = BASARIMLAR.map((b) => ({ b, d: durum(b) })).sort((a, z) => {
      const rank = (x) => (x.d.bitti && !x.d.alindi ? 0 : x.d.alindi ? 2 : 1);
      return rank(a) - rank(z) || (z.d.ilerleme / z.d.hedef) - (a.d.ilerleme / a.d.hedef);
    });
    const w = W - 24, h = 44, x = 12;
    let y = 8;
    liste.forEach(({ b, d }) => {
      const hazir = d.bitti && !d.alindi;
      const g = this.add.graphics();
      g.fillStyle(hazir ? C.greenD : C.edge).fillRoundedRect(x, y + 3, w, h, 6);
      g.fillStyle(hazir ? 0xEAF6C8 : d.alindi ? C.grey : C.panel).fillRoundedRect(x, y, w, h, 6);
      c.add(g);
      const ik = ikon(this, 'icon-star', x + 20, y + h / 2, 22);
      if (!d.bitti) { ik.setAlpha?.(0.35); }
      c.add(ik);
      c.add(yazi(this, x + 40, y + 12, b.ad, 12, d.alindi ? C.soft : C.text, { ox: 0, bold: true }));
      c.add(yazi(this, x + 40, y + 26, b.acik, 10, C.soft, { ox: 0 }));
      const bx = x + w - 38;
      const bw = 80;
      c.add(cubuk(this, bx - 130 - bw, y + 36, bw, 5, d.ilerleme / d.hedef, hazir || d.alindi ? C.greenD : C.blue));
      c.add(yazi(this, bx - 130 - bw - 4, y + 38, `${sayi(d.ilerleme)}/${sayi(d.hedef)}`, 9, C.soft, { ox: 1 }));
      if (d.alindi) c.add(ikon(this, 'icon-check', bx, y + h / 2, 22));
      else {
        odulSatir(this, c, bx - 36, y + h / 2 - 3, b.odul, { boyut: 10 });
        const bt = dugme(this, bx, y + h / 2 - 1, 62, 30, 'Al', (btn) => {
          const r = odulAl(b.id); if (!r) return;
          const p = dunyaPos(btn); ucus(this, p.x, p.y - 8, '+ ' + odulMetni(r), C.greenD, 12);
          this.time.delayedCall(250, () => this.ciz());
        }, { size: 13 });
        bt.setEnabled(hazir);
        if (hazir) this.tweens.add({ targets: bt, scale: 1.06, duration: 500, yoyo: true, repeat: -1 });
        c.add(bt);
      }
      y += h + 8;
    });
    this.k.ayarla(y + 4);
  }
}
