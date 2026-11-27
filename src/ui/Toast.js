import Phaser from 'phaser';
import { bus } from '../bus.js';
import { C, yazi, panel, ikon } from './ortak.js';
import { RES, fitUiCamera } from '../res.js';

// Her sahnenin üstünde paralel çalışır; bus 'toast' olayını gösterir: { text, icon }
export class Toast extends Phaser.Scene {
  constructor() { super('Toast'); }
  create() {
    this.kuyruk = []; this.mesgul = false;
    const f = (t) => { this.kuyruk.push(t); this.sonraki(); };
    fitUiCamera(this);
    const r = () => fitUiCamera(this); // sahne kalıcı: yeniden başlamaz, yalnızca kamerayı oturtur
    bus.on('toast', f);
    this.scale.on('resize', r);
    this.events.once('shutdown', () => { bus.off('toast', f); this.scale.off('resize', r); });
  }
  sonraki() {
    if (this.mesgul || !this.kuyruk.length) return;
    this.mesgul = true;
    this.scene.bringToTop();
    const { text, icon } = this.kuyruk.shift();
    const W = RES.w;
    const c = this.add.container(W / 2, -34);
    const t = yazi(this, 0, 0, text, 12, C.white, { bold: true, wrap: Math.min(W - 80, 360) });
    const w = Math.max(160, t.width + 52), h = Math.max(26, t.height + 12);
    const g = this.add.graphics();
    g.fillStyle(0x4A3228).fillRoundedRect(-w / 2, -h / 2 + 2, w, h, 6);
    g.fillStyle(C.text).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    g.fillStyle(C.green).fillRect(-w / 2, -h / 2 + 4, 3, h - 8);
    t.x = 10;
    c.add([g, t]);
    c.add(ikon(this, icon || 'icon-star', -w / 2 + 18, 0, 16));
    this.tweens.add({ targets: c, y: 8 + h / 2, duration: 260, ease: 'Back.easeOut', onComplete: () => {
      this.time.delayedCall(2200, () => this.tweens.add({ targets: c, y: -40, duration: 220, onComplete: () => { c.destroy(); this.mesgul = false; this.sonraki(); } }));
    } });
  }
}
