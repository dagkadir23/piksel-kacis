import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, ikon, notr, sayi } from './ortak.js';
import { getSave } from '../meta/save.js';
import { odulluIste, REKLAM_VAR } from '../meta/reklam.js';
import { devamFiyat, DEVAM_SURE, elmasYeter, elmasOde } from '../meta/devam.js';
import { toast } from '../meta/ortak.js';

// Geri sayım rakamı: Tiny5 büyük boyutta (24-32 px) ve kesirli kamera zoom'unda 0/3/8/9 gibi eğri rakamları noktalı/dağınık çiziyordu
// (docs/para-onizleme/08-devam-et.png). Font yerine 3×5 piksel şablonundan Graphics ile çizilir: her zoom'da keskin ve okunaklı.
const RAKAM = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function pikselSayi(s, x, y, renk, px = 6) {
  const g = s.add.graphics();
  return {
    g,
    setText(t) {
      g.clear();
      const str = String(t), w = str.length * 4 * px - px; // rakamlar arası 1 piksel boşluk
      str.split('').forEach((ch, k) => {
        const sb = RAKAM[+ch]; if (!sb) return;
        for (let i = 0; i < 15; i++) if (sb[i] === '1') {
          const cx = Math.round(x - w / 2) + k * 4 * px + (i % 3) * px, cy = Math.round(y - 2.5 * px) + Math.floor(i / 3) * px;
          g.fillStyle(renk).fillRect(cx, cy, px, px);
        }
      });
    },
  };
}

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
    this.sayac = pikselSayi(this, W / 2, py + 76, C.red);
    this.sayac.setText(this.kalan);
    const by = py + 118;
    if (REKLAM_VAR) {
      const r = dugme(this, W / 2 - 76, by, 138, 36, 'Reklam izle', () => this.reklamIzle(), { icon: 'icon-gift', iconSize: 18, size: 13 });
      if (!d.reklam) r.setEnabled(false);
      yazi(this, W / 2 - 76, by + 28, d.reklam ? 'Bu denemede 1 kez' : 'Hakkın doldu', 12, C.soft);
    }
    const ex = REKLAM_VAR ? W / 2 + 76 : W / 2; // reklamsız sürümde yalnızca elmasla devam
    dugme(this, ex, by, 138, 36, `${this.fiyat} elmas`, () => this.elmasIle(), { icon: 'icon-gem', iconSize: 18, size: 13, fill: C.blue, edge: C.blueD, text: C.white });
    yazi(this, ex, by + 28, `Elmasın: ${sayi(getSave().gems)}`, 12, C.soft);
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
