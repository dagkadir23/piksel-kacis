// Tüm görselleri yükler (Kenney + public/assets/extra/manifest.json), dokuları/animasyonları kurar.
// Sonra Menu'ye geçer; Menu sahnesi yoksa doğrudan Game (bölüm 1).
// Geliştirme kolaylığı: adres çubuğunda ?bolum=N (veya ?bolum=test) varsa doğrudan o bölüm açılır.
import Phaser from 'phaser';
import { buildTileTextures } from './tiles.js';
import { setupAssets } from './assets.js';
import { RES, fitUiCamera } from '../res.js';

export class Preload extends Phaser.Scene {
  constructor() { super('Preload'); }

  init(data) { this.manifest = data?.manifest || null; }

  preload() {
    fitUiCamera(this);
    const W = RES.w, H = RES.h;
    const bar = this.add.rectangle(W / 2 - 80, H / 2, 0, 6, 0xb6d53c).setOrigin(0, 0.5);
    this.add.rectangle(W / 2, H / 2, 164, 10).setStrokeStyle(1, 0x434a5f);
    this.add.text(W / 2, H / 2 - 18, 'Yükleniyor…', { fontFamily: '"Tiny5"', fontSize: '12px', color: '#434A5F' }).setOrigin(0.5);
    this.load.on('progress', (p) => { bar.width = 160 * p; });

    this.load.spritesheet('kenney', 'assets/kenney/tilemap_packed.png', { frameWidth: 16, frameHeight: 16 });
    // Dünya arka plan katmanları (scripts/cizim-arkaplan.py): 6 dünya × {uzak, orta, yakın, bulut} + güneş
    this.load.image('bg-sun', 'assets/bg/sun.png');
    for (let w = 1; w <= 6; w++) for (const k of ['far', 'mid', 'near', 'cloud']) this.load.image(`bg-w${w}-${k}`, `assets/bg/w${w}-${k}.png`);
    const m = this.manifest;
    for (const s of m?.spritesheets || []) {
      if (!s?.key || !s.file || this.textures.exists(s.key)) continue;
      const cfg = { frameWidth: s.frameWidth || 16, frameHeight: s.frameHeight || 16 };
      if (s.frames) cfg.endFrame = s.frames - 1;
      this.load.spritesheet(s.key, `assets/extra/${s.file}`, cfg);
    }
    for (const i of m?.images || []) {
      if (!i?.key || !i.file || this.textures.exists(i.key)) continue;
      this.load.image(i.key, `assets/extra/${i.file}`);
    }
  }

  create() {
    buildTileTextures(this);
    setupAssets(this, this.manifest);
    const q = new URLSearchParams(window.location.search);
    const b = q.get('bolum');
    const direct = b === 'test' ? 0 : Number(b);
    if (b && Number.isFinite(direct)) this.scene.start('Game', { levelId: direct });
    else if (this.scene.manager.keys.Menu) this.scene.start('Menu');
    else this.scene.start('Game', { levelId: 1 });
  }
}
