// Yazı tipini ve (varsa) ek çizim manifest'ini bekler, sonra Preload'a geçer.
import Phaser from 'phaser';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    const fonts = document.fonts
      ? Promise.all([
        document.fonts.load('16px "Pixelify Sans"'),
        document.fonts.load('700 16px "Pixelify Sans"'),
        document.fonts.load('16px "Pixelify Sans"', 'ğüşıöçĞÜŞİÖÇ'),
      ]).catch(() => {})
      : Promise.resolve();
    const timeout = new Promise((r) => setTimeout(r, 2500));
    const manifest = fetch('assets/extra/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => (m && typeof m === 'object' ? m : null))
      .catch(() => null);
    Promise.all([Promise.race([fonts, timeout]), manifest])
      .then(([, m]) => this.scene.start('Preload', { manifest: m }));
  }
}
