import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, oyuncuGorsel, ucus, sayi, notr, kayitDinle } from './ortak.js';
import { SKINLER, sahip, satinAl, sec, PARCA_GEREK } from '../meta/magaza.js';
import { getSave, getSkin } from '../meta/save.js';
import { toast } from '../meta/ortak.js';

export class Shop extends Phaser.Scene {
  constructor() { super('Shop'); }
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Mağaza', { anahtar: true });
    yazi(this, W / 2, 48, 'Karakterini seç. Sandıklardan skin parçası da düşer.', 11, C.soft);
    this.kutu = this.add.container(0, 0);
    this.ciz();
  }
  ciz() {
    const W = this.W, c = this.kutu;
    c.removeAll(true);
    const pad = 10, gap = 6, n = SKINLER.length, cw = (W - pad * 2 - gap * (n - 1)) / n, top = 60, ch = 196;
    const sv = getSave();
    SKINLER.forEach((k, i) => {
      const x = pad + i * (cw + gap), cx = x + cw / 2;
      const giyili = getSkin() === k.id, bende = sahip(k.id);
      const g = this.add.graphics();
      g.fillStyle(giyili ? C.greenD : C.edge).fillRoundedRect(x, top + 3, cw, ch, 8);
      g.fillStyle(giyili ? 0xEAF6C8 : C.panel).fillRoundedRect(x, top, cw, ch, 8);
      c.add(g);
      c.add(yazi(this, cx, top + 16, k.ad, 14, C.text, { bold: true }));
      // önizleme zemini
      const z = this.add.graphics();
      z.fillStyle(C.bg).fillRoundedRect(x + 8, top + 32, cw - 16, 76, 6);
      c.add(z);
      const o = oyuncuGorsel(this, k.id, cx, top + 74, 3.5);
      if (!bende) { o.setAlpha ? o.setAlpha(0.55) : null; }
      c.add(o);
      if (!bende) c.add(ikon(this, 'icon-lock', cx + cw / 2 - 20, top + 44, 16));
      // alt kısım
      const by = top + ch - 24;
      if (bende) {
        const b = dugme(this, cx, by, cw - 16, 32, giyili ? 'Giyildi' : 'Seç', () => { sec(k.id); this.ciz(); }, giyili ? { size: 12 } : { ...notr, size: 12 });
        b.setEnabled(!giyili);
        if (giyili) b.setEnabled(true), b.disableInteractive?.();
        c.add(b);
        c.add(yazi(this, cx, top + 124, giyili ? 'Şu an bu skin' : 'Sahipsin', 11, C.soft));
      } else {
        const f = k.fiyat, tur = f.coins ? 'coins' : 'gems';
        const para = f.coins ?? f.gems;
        c.add(ikon(this, f.coins ? 'icon-coin' : 'icon-gem', cx - 14, top + 128, 16));
        c.add(yazi(this, cx - 4, top + 128, sayi(para), 14, C.text, { ox: 0, bold: true }));
        const par = sv.skinShards[k.id] || 0;
        c.add(yazi(this, cx, top + 150, `Parça ${par}/${PARCA_GEREK}`, 10, C.soft));
        const yeter = sv[tur] >= para;
        const b = dugme(this, cx, by + 2, cw - 16, 32, 'Satın Al', (btn) => {
          if (!yeter) { toast(f.coins ? `Yetersiz altın: ${para - sv.coins} altın daha gerek` : `Yetersiz elmas: ${para - sv.gems} elmas daha gerek`, f.coins ? 'icon-coin' : 'icon-gem'); return; }
          const r = satinAl(k.id);
          if (r.ok) { toast(`${k.ad} skin artık senin!`, 'icon-shop'); this.ciz(); }
        }, { size: 12, ...(yeter ? {} : { fill: C.grey, edge: C.greyD, text: C.soft }) });
        c.add(b);
      }
    });
  }
}
