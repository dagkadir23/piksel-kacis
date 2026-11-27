import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, ucus, zipla, pop, notr } from './ortak.js';
import { sandikAc, anahtarSayisi, sonrakiAnahtar } from '../meta/sandik.js';
import { SKINLER } from '../meta/magaza.js';
import { getSave } from '../meta/save.js';
import { toast } from '../meta/ortak.js';
import { odulluIste, hak } from '../meta/reklam.js';
import { ekle } from '../meta/ekonomi.js';

export class Chest extends Phaser.Scene {
  constructor() { super('Chest'); }
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Sandıklar', { anahtar: true });
    this.cx = W / 2; this.cy = 118;
    this.sandik = this.add.container(this.cx, this.cy);
    this.cizSandik(false);
    this.bilgi = yazi(this, W / 2, 178, '', 12, C.text, { bold: true });
    this.alt = yazi(this, W / 2, 196, '', 11, C.soft);
    this.odul = this.add.container(W / 2, 100).setVisible(false).setDepth(8);
    this.dugme = dugme(this, W / 2, 238, 240, 40, '', () => this.ac(), { size: 15, icon: 'icon-key', iconSize: 18 });
    this.yaz();
  }
  yaz() {
    const k = anahtarSayisi();
    this.bilgi.setText(`Anahtarın: ${k}`);
    const kalan = sonrakiAnahtar();
    this.alt.setText(`Her 3 bölümde 1 anahtar kazanırsın. Sonraki anahtara ${kalan} bölüm kaldı.`);
    this.dugme.setLabel(k > 0 ? 'Sandığı Aç' : hak('anahtar') > 0 ? 'Reklam izle: +1 anahtar' : 'Anahtar yok');
    this.dugme.setEnabled(true);
    this.dugme.setColors(k > 0 ? C.green : C.grey, k > 0 ? C.greenD : C.greyD);
  }
  cizSandik(acik) {
    const c = this.sandik;
    c.removeAll(true);
    c.rotation = 0;
    const T = this.textures;
    if (T.exists('chest') && T.get('chest').frameTotal > 2) { const im = this.add.image(0, 0, 'chest', acik ? 1 : 0); im.setScale(96 / im.width); c.add(im); return; }
    if (acik && T.exists('chest-open')) { const im = this.add.image(0, 0, 'chest-open'); im.setScale(96 / im.width); c.add(im); return; }
    if (T.exists('chest')) { const im = this.add.image(0, 0, 'chest'); im.setScale(96 / im.width); c.add(im); return; }
    const g = this.add.graphics();
    const k = 6;
    g.fillStyle(0x7E5440).fillRoundedRect(-8 * k, -2 * k + 3, 16 * k, 10 * k, 6);
    g.fillStyle(0x9C6B4E).fillRoundedRect(-8 * k, -2 * k, 16 * k, 10 * k, 6);
    g.fillStyle(C.gold).fillRect(-8 * k, 1 * k, 16 * k, 1.5 * k);
    if (!acik) {
      g.fillStyle(0xB98366).fillRoundedRect(-8 * k, -8 * k, 16 * k, 7 * k, 8);
      g.fillStyle(C.gold).fillRect(-8 * k, -2.5 * k, 16 * k, 1.5 * k).fillRect(-1.5 * k, -3 * k, 3 * k, 5 * k);
    } else {
      g.fillStyle(0xB98366).fillRoundedRect(-8 * k, -12 * k, 16 * k, 4 * k, 6);
      g.fillStyle(0x4A3228).fillRect(-7 * k, -2 * k, 14 * k, 2.5 * k);
      g.fillStyle(C.gold).fillRect(-2 * k, -3 * k, 4 * k, 3 * k);
    }
    c.add(g);
  }
  ac() {
    if (this.mesgul) return;
    if (anahtarSayisi() < 1) {
      if (hak('anahtar') > 0) { this.mesgul = true; odulluIste('anahtar').then((ok) => { this.mesgul = false; if (ok) { ekle('keys', 1); toast('+1 anahtar kazandın', 'icon-key'); } if (this.scene.isActive()) this.yaz(); }); return; }
      toast('Anahtarın yok: her 3 bölümde 1 anahtar kazanırsın', 'icon-key'); return;
    }
    const r = sandikAc();
    if (!r) return;
    this.mesgul = true;
    this.dugme.setEnabled(false);
    this.odul.setVisible(false);
    this.tweens.add({ targets: this.sandik, angle: { from: -7, to: 7 }, duration: 70, yoyo: true, repeat: 6, onComplete: () => {
      this.sandik.angle = 0; this.cizSandik(true); zipla(this, this.sandik);
      this.goster(r);
    } });
  }
  goster(r) {
    const o = this.odul; o.removeAll(true); o.setVisible(true);
    let ik, t1, t2 = '';
    if (r.tur === 'coins') { ik = 'icon-coin'; t1 = `+${r.n} altın`; }
    else if (r.tur === 'gems') { ik = 'icon-gem'; t1 = `+${r.n} elmas`; }
    else {
      const ad = SKINLER.find((s) => s.id === r.skin)?.ad;
      ik = 'icon-shop'; t1 = r.acildi ? `Yeni skin: ${ad}!` : `${ad} skin parçası`; t2 = r.acildi ? 'Mağazadan seçebilirsin' : `Parça ${r.parca}/${r.gerek}`;
    }
    const pw = 220;
    const g = this.add.graphics();
    g.fillStyle(C.greenD).fillRoundedRect(-pw / 2, -28 + 3, pw, 56, 8);
    g.fillStyle(0xEAF6C8).fillRoundedRect(-pw / 2, -28, pw, 56, 8);
    o.add([g, ikon(this, ik, -pw / 2 + 28, 0, 30), yazi(this, 12, t2 ? -8 : 0, t1, 15, C.text, { bold: true }), yazi(this, 12, 10, t2, 11, C.soft)]);
    o.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: o, scale: 1, alpha: 1, y: 62, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(700, () => { this.mesgul = false; this.yaz(); });
    this.time.delayedCall(2600, () => { if (!this.mesgul) { this.tweens.add({ targets: o, alpha: 0, duration: 300 }); this.cizSandik(false); } });
  }
}
