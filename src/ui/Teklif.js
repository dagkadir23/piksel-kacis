import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, ikon, notr, canliKarakter } from './ortak.js';
import { getSave, writeSave } from '../meta/save.js';
import { urunBul, urunAl, odulMetniOzet } from '../meta/satin.js';
import { urunler } from '../platform/yerel.js';
import { toast } from '../meta/ortak.js';

// Başlangıç paketi vitrini: oyunun ilk 2 gününde ana menüde bir kez öne çıkar (sonra yalnızca mağazada).
export class Teklif extends Phaser.Scene {
  constructor() { super('Teklif'); }
  create() {
    const W = temel(this);
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    this.scene.bringToTop();
    getSave().teklif.baslangicGosterildi = true; writeSave();
    const u = urunBul('baslangic_paketi');
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 360, ph = 190, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    const g = this.add.graphics();
    g.fillStyle(C.goldD).fillRoundedRect(px, py + 3, pw, ph, 8); g.fillStyle(0xFFF1E6).fillRoundedRect(px, py, pw, ph, 8);
    yazi(this, W / 2, py + 24, 'Başlangıç Paketi', 20, C.text, { bold: true });
    yazi(this, W / 2, py + 46, 'Yalnızca bir kez alınabilir', 12, C.soft);
    const sat = [['icon-gem', '150 elmas'], ['icon-coin', '3000 altın'], ['icon-star', '1 nadir karakter']];
    sat.forEach(([ik, a], i) => { ikon(this, ik, px + 90, py + 76 + i * 22, 18); yazi(this, px + 108, py + 76 + i * 22, a, 14, C.text, { ox: 0, bold: true }); });
    canliKarakter(this, 'robot', px + pw - 70, py + 96, 4);
    this.fiyat = '…';
    this.al = dugme(this, W / 2 + 80, py + ph - 26, 150, 32, this.fiyat, () => this.satinAl(), { size: 14 });
    urunler([u.sku]).then((l) => { if (this.al?.active && l[0]) this.al.setLabel(l[0].fiyat); }).catch(() => {});
    dugme(this, W / 2 - 80, py + ph - 26, 130, 32, 'Sonra', () => this.scene.stop(), { ...notr, size: 13 });
  }
  async satinAl() {
    if (this.mesgul) return;
    this.mesgul = true;
    const r = await urunAl('baslangic_paketi');
    this.mesgul = false;
    if (r.ok) { toast(`Satın alındı: ${odulMetniOzet(r.ozet)}`, 'icon-shop'); this.scene.stop(); }
    else if (!r.iptal) toast(r.hata, 'icon-shop');
  }
}
