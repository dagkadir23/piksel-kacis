import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, ikon, notr, sayi } from './ortak.js';
import { getSave } from '../meta/save.js';
import { odulluIste } from '../meta/reklam.js';
import { devamFiyat, DEVAM_SURE, elmasYeter, elmasOde } from '../meta/devam.js';
import { toast } from '../meta/ortak.js';

const NEDEN = { dead: 'Canların bitti', caught: 'Canavar seni yakaladı', fell: 'Boşluğa düştün' };

// Tüm canlar bitince Game üstünde açılır: reklam ya da elmasla kaldığın yerden devam, ya da vazgeç.
// init: { g: Game sahnesi, sayi, reklamKullanildi, reklam: reklam teklif edilebilir mi, reason }
export class Devam extends Phaser.Scene {
  constructor() { super('Devam'); }
  init(d) { this.d = d; }
  create() {
    const W = temel(this);
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    this.scene.bringToTop();
    const d = this.d;
    this.mesgul = false; this.bitti = false; this.kalan = DEVAM_SURE;
    this.fiyat = devamFiyat(d.sayi);
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 330, ph = 188, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    panel(this, px, py, pw, ph, { r: 8 });
    yazi(this, W / 2, py + 24, 'Devam etmek ister misin?', 18, C.text, { bold: true });
    yazi(this, W / 2, py + 46, NEDEN[d.reason] || 'Bitti', 12, C.soft);
    this.sayac = yazi(this, W / 2, py + 76, String(this.kalan), 30, C.red, { bold: true });
    const by = py + 118;
    const r = dugme(this, W / 2 - 76, by, 138, 36, 'Reklam izle', () => this.reklamIzle(), { icon: 'icon-gift', iconSize: 18, size: 13 });
    if (!d.reklam) r.setEnabled(false);
    dugme(this, W / 2 + 76, by, 138, 36, `${this.fiyat} elmas`, () => this.elmasIle(), { icon: 'icon-gem', iconSize: 18, size: 13, fill: C.blue, edge: C.blueD, text: C.white });
    yazi(this, W / 2 - 76, by + 28, d.reklam ? 'Bu denemede 1 kez' : 'Hakkın doldu', 12, C.soft);
    yazi(this, W / 2 + 76, by + 28, `Elmasın: ${sayi(getSave().gems)}`, 12, C.soft);
    dugme(this, W / 2, py + ph + 16 > H - 14 ? py + ph - 14 : py + ph + 16, 110, 24, 'Vazgeç', () => this.sonuc('vazgec'), { ...notr, size: 12 });
    this.time.addEvent({ delay: 1000, loop: true, callback: () => {
      if (this.mesgul || this.bitti) return;
      this.kalan--; this.sayac.setText(String(Math.max(0, this.kalan)));
      if (this.kalan <= 0) this.sonuc('vazgec');
    } });
  }
  sonuc(yontem) {
    if (this.bitti) return;
    this.bitti = true;
    this.scene.stop();
    const g = this.d.g;
    if (yontem === 'vazgec') g.devamVazgec(); else g.devamEt(yontem);
  }
  async reklamIzle() {
    if (this.mesgul || this.bitti) return;
    this.mesgul = true;
    const ok = await odulluIste('devam');
    this.mesgul = false;
    if (ok) this.sonuc('reklam');
  }
  elmasIle() {
    if (this.mesgul || this.bitti) return;
    if (!elmasYeter(this.fiyat)) { toast(`Yetersiz elmas: ${this.fiyat - getSave().gems} elmas daha gerek`, 'icon-gem'); return; }
    if (elmasOde(this.fiyat)) this.sonuc('elmas');
  }
}
