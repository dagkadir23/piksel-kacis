import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, kaydir, engel, cubuk, odulSatir, dunyaPos, saatMetni, ucus, zipla, sayi } from './ortak.js';
import { yenile, metin, bitti, odulAl, bonusAl, hepsiBitti, BONUS_ODUL } from '../meta/gorevler.js';
import { geceyarisinaKalanMs, simdi } from '../meta/ortak.js';
import { odulMetni } from '../meta/ekonomi.js';

export class Quests extends Phaser.Scene {
  constructor() { super('Quests'); }
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Görevler', { anahtar: true });
    this.sayac = yazi(this, W / 2, 47, '', 11, C.soft);
    engel(this, 0, 36, W, 22, 11);
    this.k = kaydir(this, 0, 58, W, H - 58);
    this.ciz();
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.zaman() });
    this.zaman();
  }
  zaman() {
    const ms = geceyarisinaKalanMs();
    if (ms < 1500) { this.scene.restart(); return; }
    this.sayac.setText(`Günlük görevler ${saatMetni(ms)} sonra yenilenir`);
  }
  kart(c, y, ad, q, o = {}) {
    const W = this.W, w = W - 24, h = 46, x = 12;
    const g = this.add.graphics();
    const hazir = bitti(q) && !q.claimed;
    g.fillStyle(hazir ? C.greenD : C.edge).fillRoundedRect(x, y + 3, w, h, 6);
    g.fillStyle(hazir ? 0xEAF6C8 : q.claimed ? C.grey : C.panel).fillRoundedRect(x, y, w, h, 6);
    c.add(g);
    c.add(ikon(this, o.ikon || 'icon-quest', x + 20, y + h / 2, 20));
    c.add(yazi(this, x + 40, y + 13, o.metin || metin(q), 12, q.claimed ? C.soft : C.text, { ox: 0, bold: true }));
    const bw = Math.min(190, w - 40 - 150);
    c.add(cubuk(this, x + 40, y + 28, bw, 8, q.progress / q.target, o.renk || C.green));
    c.add(yazi(this, x + 40 + bw + 8, y + 32, `${sayi(q.progress)}/${sayi(q.target)}`, 10, C.soft, { ox: 0 }));
    const bx = x + w - 38;
    if (q.claimed) {
      c.add(ikon(this, 'icon-check', bx, y + h / 2, 22));
      odulSatir(this, c, bx - 24, y + h / 2, q.reward, { boyut: 10 });
    } else {
      odulSatir(this, c, bx - 36, y + h / 2, q.reward, { boyut: 11 });
      const b = dugme(this, bx, y + h / 2 - 1, 62, 30, 'Al', (btn) => {
        const r = o.al(); if (!r) return;
        const p = dunyaPos(btn);
        ucus(this, p.x, p.y - 8, '+ ' + odulMetni(r), C.greenD, 12);
        this.time.delayedCall(250, () => this.ciz());
      }, { size: 13 });
      b.setEnabled(bitti(q));
      if (hazir) this.tweens.add({ targets: b, scale: 1.06, duration: 500, yoyo: true, repeat: -1 });
      c.add(b);
    }
    return y + h + 8;
  }
  ciz() {
    const q = yenile(), c = this.k.c;
    c.removeAll(true);
    let y = 6;
    c.add(yazi(this, 14, y + 8, 'Günlük Görevler', 13, C.text, { ox: 0, bold: true }));
    y += 22;
    for (const g of q.list) y = this.kart(c, y, '', g, { al: () => odulAl(g) });
    // bonus sandık
    const bq = { progress: q.list.filter(bitti).length, target: 3, claimed: q.bonusClaimed, reward: BONUS_ODUL };
    y = this.kart(c, y, '', bq, { metin: '3 görevi bitir: bonus sandık', ikon: 'icon-chest', renk: C.gold, al: () => bonusAl() });
    y += 6;
    c.add(yazi(this, 14, y + 8, 'Haftalık Görev', 13, C.text, { ox: 0, bold: true }));
    y += 22;
    y = this.kart(c, y, '', q.weekly, { renk: C.blue, ikon: 'icon-trophy', al: () => odulAl(q.weekly) });
    this.k.ayarla(y + 8);
  }
}
