import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, notr } from './ortak.js';
import { sahteKur } from '../platform/yerel.js';

// Kabuk (Expo) yokken reklam ve satın alma için oyun içi sahte arayüz (tarayıcı alert/confirm kullanılmaz).
// istek: { tur:'odullu' } | { tur:'gecis' } | { tur:'satin', sku, baslik, fiyat }; cevap(true|false) bir kez çağrılır.
export class Katman extends Phaser.Scene {
  constructor() { super('Katman'); }
  init(d) { this.d = d || {}; }
  create() {
    const W = temel(this);
    this.scene.bringToTop();
    this.bitti = false;
    this.events.once('shutdown', () => { if (!this.bitti) { this.bitti = true; this.d.cevap?.(false); } });
    const { istek } = this.d;
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.9).setInteractive();
    const pw = 320, ph = 170, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    panel(this, px, py, pw, ph, { r: 8 });
    if (istek.tur === 'satin') this.satin(W, px, py, pw, istek); else this.reklam(W, px, py, pw, istek);
  }
  kapat(v) {
    if (this.bitti) return;
    this.bitti = true;
    this.d.cevap?.(v);
    this.scene.stop();
  }
  reklam(W, px, py, pw, istek) {
    const odullu = istek.tur === 'odullu', sure = odullu ? 3000 : 2000;
    yazi(this, W / 2, py + 28, 'TEST REKLAMI', 20, C.red, { bold: true });
    yazi(this, W / 2, py + 54, odullu ? 'Ödüllü reklam (test)' : 'Geçiş reklamı (test)', 12, C.soft);
    yazi(this, W / 2, py + 76, 'Gerçek sürümde burada bir reklam oynar.', 12, C.text);
    const bx = px + 30, bw = pw - 60, by = py + 96;
    const g = this.add.graphics();
    const kalan = yazi(this, W / 2, by + 22, '', 12, C.soft);
    const o = { v: 0 };
    this.tweens.add({ targets: o, v: 1, duration: sure, ease: 'Linear',
      onUpdate: () => { g.clear(); g.fillStyle(C.panelD).fillRoundedRect(bx, by, bw, 8, 4); g.fillStyle(C.green).fillRoundedRect(bx, by, Math.max(8, bw * o.v), 8, 4); kalan.setText(`${Math.max(0, Math.ceil(sure * (1 - o.v) / 1000))} sn`); },
      onComplete: () => { kalan.setText(odullu ? 'Ödül hazır!' : 'Tamam'); this.time.delayedCall(450, () => this.kapat(odullu ? true : undefined)); } });
    if (odullu) dugme(this, W / 2, py + ph - 24, 150, 26, 'Atla (ödül yok)', () => this.kapat(false), { ...notr, size: 12 });
  }
  satin(W, px, py, pw, istek) {
    yazi(this, W / 2, py + 26, 'TEST SATIN ALMA', 18, C.red, { bold: true });
    yazi(this, W / 2, py + 56, istek.baslik || istek.sku, 16, C.text, { bold: true });
    yazi(this, W / 2, py + 80, istek.fiyat || '', 16, C.goldD, { bold: true });
    yazi(this, W / 2, py + 104, 'Gerçek sürümde Google Play ödeme penceresi açılır.', 11, C.soft, { wrap: pw - 30 });
    dugme(this, W / 2 - 74, py + 142, 130, 30, 'Vazgeç', () => this.kapat(false), { ...notr, size: 13 });
    dugme(this, W / 2 + 74, py + 142, 130, 30, 'Satın Al', () => this.kapat(true), { size: 13 });
  }
}
export function katmanKur(game) {
  sahteKur((istek) => new Promise((res) => {
    if (game.scene.isActive('Katman')) game.scene.stop('Katman');
    game.scene.run('Katman', { istek, cevap: res });
  }));
}
