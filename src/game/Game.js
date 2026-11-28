// Oynanış sahnesi: seviyeyi kurar, fizik/nesne/düşman mantığını yürütür, Hud'u paralel açar.
// Olaylar (bus): level:start, level:complete, level:fail, stat — docs/SOZLESME.md §3.
import Phaser from 'phaser';
import { TILE, PHYS, SADE } from '../config.js';
import { bus } from '../bus.js';
import { getSkin } from '../meta/save.js';
import { devamSecenekleri } from '../meta/devam.js';
import { ctl, resetCtl } from './input.js';
import { sfx } from './sfx.js';
import { buzz } from './haptics.js';
import { TEX, frameCount, playerFrames, playLoop } from './assets.js';
import { GROUND_KEY, KT, groundTileAt } from './tiles.js';
import { getLevel, levelIds, nextLevelId } from './levels.js';
import { Player, BODY_H } from './Player.js';
import { RES } from '../res.js';
import { Kayit, ORNEK_MS, coz, ornekAl, FarkIzleyici, bitir as hayaletBitir } from '../meta/hayalet.js';

const T = TILE;
const DECO = { m: [30, 31], r: [32, 33], v: [34, 35], n: [36, 37] };

// ---- Paralaks arka plan (docs/SEVIYE-URETICI.md dünya tablosu) ----
// Katman dokuları gri maske (scripts/cizim-arkaplan.py); renk burada verilir: ufuk rengiyle karıştırılmış
// (havada kaybolma) soluk tonlar, böylece ön plandaki çizgili karo/düşman/altın hep daha belirgin kalır.
// sky: [sabah, öğle, akşam] × [tepe, ufuk]; tint: [uzak, orta, yakın]; mix: ufka karışım oranı.
const BG_WORLD = {
  1: { sky: [[0xF7DAC8, 0xFDEDCB], [0xD6E9E6, 0xF6F1DD], [0xF1BFAE, 0xFBD8A6]], tint: [0x8FC4B0, 0x86BC98, 0x93C985], mix: [0.50, 0.58, 0.66] },
  2: { sky: [[0xF8DFCC, 0xFDEED6], [0xEDE8D6, 0xFAF3E0], [0xEFC8B4, 0xFAD9B0]], tint: [0xB6B3D6, 0xA3C79C, 0xD3A2B6], mix: [0.50, 0.56, 0.62] },
  3: { sky: [[0xF5D2B8, 0xFBE3C4], [0xF3DCC0, 0xFBEBD2], [0xE9AE96, 0xF6C79A]], tint: [0xD9A78A, 0xCC8F74, 0xBD7F66], mix: [0.46, 0.54, 0.62] },
  4: { sky: [[0xD9D5DE, 0xEBE3E3], [0xC9D3E2, 0xE3E7EA], [0xBDA9BC, 0xE1BFB5]], tint: [0x98A2BA, 0x8C96AE, 0x7E889F], mix: [0.42, 0.50, 0.58] },
  5: { sky: [[0xD6DDEA, 0xEDE6E8], [0xC4DDEE, 0xE6F0F2], [0xC8B2CC, 0xEFC9C4]], tint: [0xAAC0DC, 0x9CB2D2, 0x8CA2C5], mix: [0.42, 0.50, 0.58] },
  6: { sky: [[0xE6D2EA, 0xF8DDE0], [0xCFD6F0, 0xF0E6F2], [0xD8A9C9, 0xF6C2B6]], tint: [0xB9A9D9, 0xD9A2BA, 0x9DC5D1], mix: [0.50, 0.58, 0.66] },
};
// Katman: fx/fy kamera kayma oranı, row doku zemin satırı, frac ufuk çizgisinin ekran yüksekliğindeki oranı.
const BG_LAYERS = [
  { k: 'far', fx: 0.12, fy: 0.08, row: 300, frac: 0.58 },
  { k: 'mid', fx: 0.28, fy: 0.14, row: 308, frac: 0.64 },
  { k: 'near', fx: 0.50, fy: 0.22, row: 316, frac: 0.70 },
];
const SKY_BANDS = 7;
const lerpRgb = (a, b, t) => {
  const c = (sh) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};
const ENEMY = { g: 'grub', b: 'bee', f: 'fly' };
const ENEMY_FRAME = { grub: 55, bee: 51, fly: 53 };
const SPRING_VEL = 480, STOMP_VEL = 250, STOMP_VEL_HELD = 330;
const BULLET_SPEED = 330, FIRE_CD = 250, CRATE_COINS = 3;
const FONT = '"Tiny5"';

export class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  // data: { levelId, rakip? } — rakip: yarış hayaleti { kimlik ('ben' | oyuncuId), ad, karakter, sureMs, veri (base64) }
  init(data) { const n = Number(data?.levelId); this.levelId = Number.isFinite(n) && n >= 0 ? n : 1; this.rakipVeri = data?.rakip || null; }

  create() {
    let lv = getLevel(this.levelId);
    if (!lv) { this.levelId = levelIds()[0]; lv = getLevel(this.levelId); }
    this.level = lv;
    // Sahne nesnesi yeniden kullanılır: önceki bölümden kalan (yok edilmiş) arka plan başvurusu applyZoom'da
    // "null.setSize" hatası verip sahne açılışını yarıda bırakıyor ve oyun donuyordu.
    this.bg = null; this.camT = null;
    resetCtl();
    this.finished = false; this.respawning = false;
    this.lives = 3; this.maxLives = 3;
    this.devamSayisi = 0; this.devamReklam = false; this.devamBekle = false; this.gecmis = [];
    this.coins = 0; this.coinsTotal = 0; this.gems = new Set(); this.gemsTotal = 0;
    this.kills = 0; this.deaths = 0; this.damageTaken = 0; this.timeMs = 0;
    this.lastFire = -1e9; this.lastFireSeen = ctl.fireAt; this.pendingFire = -1e9;
    this.now = this.game.loop.time; this.frame = 0;
    this.mode = lv.mode || 'normal';
    this.timeLimit = Number(lv.timeLimit) || 0;
    this.blaster = !!lv.player?.blaster;
    this.doubleJump = !!lv.player?.doubleJump || this.levelId >= 2;
    this.doorInfo = null; this.chaser = null; this.chaserDist = 0;

    this.parseGrid(lv);
    this.applyZoom();
    this.physics.world.setBounds(0, -T * 6, this.worldW, this.worldH + T * 12);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.buildBackground();
    this.buildTiles();
    this.buildItems();
    this.createFx();
    this.buildEnemies();
    this.buildObjects();
    this.createPlayer();
    this.kurHayalet();
    this.createColliders();
    this.setupCamera();

    this.scale.on('resize', this.applyZoom, this);
    this.events.once('shutdown', () => { this.scale.off('resize', this.applyZoom, this); this.scene.stop('Devam'); });

    this.hudScene = this.scene.get('Hud');
    this.scene.launch('Hud', { levelId: this.levelId });
    bus.emit('level:start', { levelId: this.levelId });
  }

  // ---------- Seviye çözümleme ----------
  parseGrid(lv) {
    const raw = lv.grid.map((r) => String(r));
    this.W = Math.max(...raw.map((r) => r.length));
    this.H = raw.length;
    this.rows = raw.map((r) => r.padEnd(this.W, '.'));
    this.worldW = this.W * T;
    this.worldH = this.H * T;
    const { W, H, rows } = this;
    this.cell = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : rows[y][x]);
    this.solidOOB = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? true : rows[y][x] === '#');
    this.floorAt = (x, y) => { const c = this.cell(x, y); return c === '#' || c === '='; };
    this.spawn = { x: 2 * T + 8, y: (H - 3) * T };
    this.rng = new Phaser.Math.RandomDataGenerator([`lv${lv.id}`]);
  }

  // Kamera: tam sayı zoom (1 sanat pikseli = tam sayı cihaz pikseli), dikeyde ≈12 karo görünür.
  // Ekran döndürülünce sahne yeniden başlamaz; yalnızca boyut ve zoom güncellenir.
  applyZoom() {
    const cam = this.cameras.main;
    cam.setViewport(0, 0, RES.devW, RES.devH);
    cam.setZoom(RES.gameZoom);
    if (this.camT) this.snapCamera();
    this.layoutBackground();
  }

  // Kamera sarsıntısı: güç, eski 270 px'lik görünüme göre verilir; zoom/tuval boyutundan bağımsız dünya pikseline çevrilir.
  shake(ms, amt) {
    const cam = this.cameras.main;
    const px = amt * 400; // dünya pikseli
    cam.shake(ms, px / (cam.width * cam.zoom));
  }

  // Dünyaya göre 4 katmanlı paralaks: gökyüzü bantları (sabit) + güneş + bulut + uzak/orta/yakın silüet.
  // Dünya içindeki sıraya (0–24) göre gün saati kayar: sabah → öğle → akşam; renkler düz bantlar kalır.
  buildBackground() {
    const lv = this.level;
    const world = Math.min(6, Math.max(1, Number(lv.world) || Math.floor(((lv.id || 1) - 1) / 25) + 1));
    const cfg = BG_WORLD[world];
    const t = Math.min(1, Math.max(0, (((lv.id || 1) - 1) % 25) / 24));
    const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const [a, b] = t < 0.5 ? [cfg.sky[0], cfg.sky[1]] : [cfg.sky[1], cfg.sky[2]];
    const skyTop = lerpRgb(a[0], b[0], u), skyHor = lerpRgb(a[1], b[1], u);
    const bg = this.bg = { bands: [], layers: [], sun: null, t };
    for (let i = 0; i < SKY_BANDS; i++) {
      const col = lerpRgb(skyTop, skyHor, i / (SKY_BANDS - 1));
      bg.bands.push(this.add.rectangle(0, 0, 8, 8, col).setScrollFactor(0).setDepth(-30));
    }
    bg.sun = this.add.image(0, 0, 'bg-sun').setScrollFactor(0).setDepth(-29)
      .setTint(lerpRgb(0xFFF3C8, 0xFFC890, Math.max(0, t - 0.4) / 0.6));
    const white = lerpRgb(skyHor, 0xFFFFFF, 0.7);
    bg.layers.push({ ts: this.add.tileSprite(0, 0, 8, 8, `bg-w${world}-cloud`).setScrollFactor(0).setDepth(-28).setTint(white),
      fx: 0.05, fy: 0.04, row: 0, frac: 0, drift: 2 });
    BG_LAYERS.forEach((L, i) => {
      const tint = lerpRgb(skyHor, cfg.tint[i], cfg.mix[i]);
      bg.layers.push({ ts: this.add.tileSprite(0, 0, 8, 8, `bg-w${world}-${L.k}`).setScrollFactor(0).setDepth(-27 + i).setTint(tint), ...L, drift: 0 });
    });
    this.layoutBackground();
  }

  // Tuval/zoom değişince (döndürme dahil) arka plan boyutlarını ekrana göre yeniler.
  layoutBackground() {
    const bg = this.bg;
    if (!bg) return;
    const z = RES.gameZoom, vw = RES.devW / z, vh = RES.devH / z;
    const cx = RES.devW / 2, cy = RES.devH / 2;
    // Sabit (scrollFactor 0) nesneler zoom merkezine göre konumlanır: ekranın ortası = (devW/2, devH/2)
    const bh = Math.ceil(vh / SKY_BANDS) + 1;
    bg.bands.forEach((r, i) => {
      r.setSize(Math.ceil(vw) + 4, bh);
      r.setPosition(cx, cy - vh / 2 + i * (vh / SKY_BANDS) + bh / 2 - 0.5);
    });
    bg.layers.forEach((L) => { L.ts.setSize(Math.ceil(vw) + 4, Math.ceil(vh) + 4); L.ts.setPosition(cx, cy); });
    bg.vw = vw; bg.vh = vh;
    this.updateBackground();
  }

  // Kamera kaymasına göre katmanları kaydırır; konumlar cihaz pikselinin tam katına yuvarlanır (titreme/bulanıklık yok).
  updateBackground() {
    const bg = this.bg;
    if (!bg || !bg.vw) return;
    const cam = this.cameras.main, z = RES.gameZoom;
    const left = cam.scrollX + (RES.devW / 2) * (1 - 1 / z), top = cam.scrollY + (RES.devH / 2) * (1 - 1 / z);
    const maxS = Math.max(0, this.worldH - bg.vh);
    const q = (v) => Math.round(v * z) / z;
    const drift = this.time.now / 1000;
    for (const L of bg.layers) {
      L.ts.tilePositionX = q(left * L.fx + L.drift * drift) - 2;
      L.ts.tilePositionY = q(L.row - L.frac * bg.vh + L.fy * (top - maxS)) - 2;
    }
    // Güneş: gün saatine göre soldan sağa, tepe noktası öğlen; kamera ile çok hafif kayar.
    const t = bg.t, arc = Math.sin(Math.PI * (0.08 + 0.84 * t));
    const sx = bg.vw * (0.14 + 0.72 * t) - left * 0.02, sy = bg.vh * (0.50 - 0.34 * arc);
    bg.sun.setPosition(RES.devW / 2 - bg.vw / 2 + q(sx), RES.devH / 2 - bg.vh / 2 + q(sy));
  }

  buildTiles() {
    const { W, H, rows } = this;
    const map = this.make.tilemap({ tileWidth: T, tileHeight: T, width: W, height: H });
    const ts = map.addTilesetImage('ground', GROUND_KEY, T, T, 0, 0);
    this.ground = map.createBlankLayer('ground', ts, 0, 0).setDepth(0);
    const map2 = this.make.tilemap({ tileWidth: T, tileHeight: T, width: W, height: H });
    const ts2 = map2.addTilesetImage('kt', KT, T, T, 0, 0);
    this.deco = map2.createBlankLayer('deco', ts2, 0, 0).setDepth(1);
    this.plat = map2.createBlankLayer('plat', ts2, 0, 0).setDepth(2);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const ch = rows[y][x];
        if (ch === '#') this.ground.putTileAt(groundTileAt(this.solidOOB, x, y), x, y);
        else if (ch === '=') {
          const t = this.plat.putTileAt([21, 20, 21, 22][(x * 7 + y * 3) % 4], x, y);
          t.setCollision(false, false, true, false);
        } else if (ch === 't') {
          const h = 3 + ((x + y) % 2);
          const parts = h === 4 ? [58, 48, x % 2 ? 47 : 49, 38] : [58, x % 2 ? 47 : 49, 38];
          parts.forEach((f, k) => { if (y - k >= 0) this.deco.putTileAt(f, x, y - k); });
        } else if (DECO[ch]) this.deco.putTileAt(DECO[ch][(x + y) % 2], x, y);
      }
    }
    this.ground.setCollisionByExclusion([-1], true);
  }

  // Toplanabilir/tetik nesneleri: fizik gövdesi yok, sütun kovalarında elle AABB kontrolü (ucuz).
  addItem(it) {
    it.alive = true;
    const c0 = Math.floor((it.x - it.hw) / T), c1 = Math.floor((it.x + it.hw) / T);
    for (let c = c0; c <= c1; c++) {
      if (!this.itemCols.has(c)) this.itemCols.set(c, []);
      this.itemCols.get(c).push(it);
    }
    return it;
  }

  buildItems() {
    this.itemCols = new Map();
    this.checkpoints = [];
    this.crates = this.physics.add.staticGroup();
    const gems = [];
    const { W, H, rows } = this;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const ch = rows[y][x];
        const cx = x * T + 8, top = y * T, bot = top + T;
        switch (ch) {
          case 'P': this.spawn = { x: cx, y: bot }; break;
          case 'c': {
            const s = playLoop(this.add.sprite(cx, top + 8, TEX.coin).setDepth(5), TEX.coin);
            this.addItem({ kind: 'coin', x: cx, y: top + 8, hw: 5, hh: 5, sprite: s });
            this.coinsTotal++;
            break;
          }
          case 'd': gems.push({ x, y }); break;
          case 'h': {
            const s = playLoop(this.add.sprite(cx, top + 8, TEX.heart).setDepth(5), TEX.heart);
            this.tweens.add({ targets: s, y: top + 6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            this.addItem({ kind: 'heart', x: cx, y: top + 8, hw: 6, hh: 6, sprite: s });
            break;
          }
          case '^': {
            const s = this.add.sprite(cx, bot, TEX.spike).setOrigin(0.5, 1).setDepth(4);
            this.addItem({ kind: 'spike', x: cx, y: top + 12.5, hw: 5, hh: 3.5, sprite: s });
            break;
          }
          case 's': {
            const s = this.add.sprite(cx, bot, TEX.spring, 0).setOrigin(0.5, 1).setDepth(4);
            this.addItem({ kind: 'spring', x: cx, y: top + 12, hw: 6, hh: 4, sprite: s });
            break;
          }
          case 'K': {
            const s = this.add.sprite(cx, bot, TEX.checkpoint, 0).setOrigin(0.5, 1).setDepth(4).setAlpha(0.7);
            const it = this.addItem({ kind: 'checkpoint', x: cx, y: top + 6, hw: 6, hh: 10, sprite: s, gx: cx, gy: bot, on: false });
            this.checkpoints.push(it);
            break;
          }
          case 'E': {
            const s = playLoop(this.add.sprite(cx, bot, TEX.flag).setOrigin(0.5, 1).setDepth(4), TEX.flag);
            this.addItem({ kind: 'finish', x: cx, y: top + 4, hw: 6, hh: 12, sprite: s });
            break;
          }
          case 'x': {
            const c = this.crates.create(cx, top + 8, TEX.crate);
            c.setDepth(4);
            this.coinsTotal += CRATE_COINS;
            break;
          }
          default: break;
        }
      }
    }
    // Elmaslar: soldan sağa 0,1,2
    gems.sort((a, b) => a.x - b.x || a.y - b.y).forEach((g, i) => {
      const cx = g.x * T + 8, cy = g.y * T + 8;
      const s = playLoop(this.add.sprite(cx, cy, TEX.gem).setDepth(5), TEX.gem);
      this.tweens.add({ targets: s, y: cy - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.addItem({ kind: 'gem', x: cx, y: cy, hw: 6, hh: 6, sprite: s, idx: i });
    });
    this.gemsTotal = gems.length;
  }

  createFx() {
    this.dust = this.add.particles(0, 0, 'px', {
      lifespan: { min: 220, max: 380 }, speed: { min: 12, max: 42 }, angle: { min: 190, max: 350 },
      scale: { start: 1.2, end: 0 }, tint: 0xd9a482, emitting: false,
    }).setDepth(19);
    this.puff = this.add.particles(0, 0, 'px', {
      lifespan: { min: 250, max: 450 }, speed: { min: 30, max: 90 }, angle: { min: 0, max: 360 },
      scale: { start: 1.5, end: 0 }, tint: [0xffefe3, 0xd9a482, 0x434a5f], emitting: false,
    }).setDepth(19);
    this.sparkle = this.add.particles(0, 0, 'px', {
      lifespan: 350, speed: { min: 20, max: 60 }, angle: { min: 0, max: 360 },
      scale: { start: 1, end: 0 }, tint: [0xffbd20, 0xffefe3], emitting: false,
    }).setDepth(19);
    this.fxg = this.add.graphics().setDepth(30);
    this.bullets = this.physics.add.group({ allowGravity: false, maxSize: 12 });
    this.loose = this.physics.add.group({ maxSize: 40 });
    this.flashes = [];
  }

  buildEnemies() {
    this.enemies = this.physics.add.group();
    const { W, H, rows } = this;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const kind = ENEMY[rows[y][x]];
        if (kind) this.spawnEnemy(kind, x * T + 8, y * T + 8);
      }
    }
  }

  spawnEnemy(kind, x, y) {
    const e = this.enemies.create(x, y, 'kenney', ENEMY_FRAME[kind]);
    e.kind = kind; e.dead = false; e.dir = -1; e.ox = x; e.oy = y;
    e.phase = (x * 0.037) % (Math.PI * 2);
    e.setDepth(15).play('e-' + kind);
    const b = e.body;
    if (kind === 'grub') {
      b.setSize(12, 7).setOffset(2, 9);
      b.setGravityY(PHYS.gravity);
      b.setCollideWorldBounds(true);
    } else if (kind === 'bee') {
      b.setSize(10, 9).setOffset(3, 4);
      b.setAllowGravity(false);
    } else {
      b.setSize(10, 10).setOffset(3, 3);
      b.setAllowGravity(false);
    }
    return e;
  }

  buildObjects() {
    this.movers = []; this.fallers = []; this.doors = []; this.buttons = [];
    let chaserCfg = null;
    for (const o of this.level.objects || []) {
      switch (o.type) {
        case 'mover': this.makeMover(o); break;
        case 'faller': this.makeFaller(o); break;
        case 'button': {
          const s = this.add.sprite(o.x * T + 8, (o.y + 1) * T, TEX.button, 0).setOrigin(0.5, 1).setDepth(4);
          const btn = { id: o.id, duration: Number(o.durationMs) || 5000, sprite: s, down: false };
          this.buttons.push(btn);
          this.addItem({ kind: 'button', x: o.x * T + 8, y: o.y * T + 13, hw: 6, hh: 3, sprite: s, btn });
          break;
        }
        case 'door': this.makeDoor(o); break;
        case 'chaser': chaserCfg = o; break;
        case 'sign': this.makeSign(o); break;
        default: break;
      }
    }
    if (this.mode === 'chase' && !chaserCfg) chaserCfg = {};
    if (chaserCfg) this.makeChaser(chaserCfg);
  }

  // Hareketli/düşen platform: fizik için Zone (üst 8 px, tek yönlü), görsel için karo başına image.
  // Doku 3+ kareliyse 0=sol, 1=orta, 2=sağ; değilse kare 0 tekrarlanır.
  makePlatformSprite(x, y, w, key) {
    const z = this.add.zone(x, y, w * T, 8).setOrigin(0, 0);
    this.physics.add.existing(z);
    const b = z.body;
    b.setAllowGravity(false);
    b.setImmovable(true);
    b.checkCollision.down = false; b.checkCollision.left = false; b.checkCollision.right = false;
    b.friction.x = 1;
    const n = frameCount(this, key);
    z.imgs = [];
    for (let i = 0; i < w; i++) {
      const fr = n >= 3 ? (w === 1 ? 1 : i === 0 ? 0 : i === w - 1 ? 2 : 1) : 0;
      z.imgs.push(this.add.image(x + i * T, y, key, fr).setOrigin(0, 0).setDepth(3));
    }
    return z;
  }

  syncPlatform(z, ox = 0) {
    const bx = Math.round(z.body.x + ox), by = Math.round(z.body.y);
    z.imgs.forEach((im, i) => im.setPosition(bx + i * T, by));
  }

  makeMover(o) {
    const w = Number(o.w) || 3;
    const path = (Array.isArray(o.path) && o.path.length ? o.path : [[o.x, o.y]]).map(([px, py]) => ({ x: px * T, y: py * T }));
    const ts = this.makePlatformSprite(path[0].x, path[0].y, w, TEX.mover);
    let L = 0;
    const segs = [];
    for (let i = 0; i < path.length - 1; i++) {
      const d = Phaser.Math.Distance.Between(path[i].x, path[i].y, path[i + 1].x, path[i + 1].y);
      segs.push({ a: path[i], b: path[i + 1], d, s0: L });
      L += d;
    }
    this.movers.push({ ts, segs, L, speed: Number(o.speed) || 40, t: 0, p0: path[0] });
  }

  makeFaller(o) {
    const w = Number(o.w) || 2;
    const ts = this.makePlatformSprite(o.x * T, o.y * T, w, TEX.faller);
    const f = { ts, x0: o.x * T, y0: o.y * T, state: 'idle', t: 0, vy: 0 };
    ts.faller = f;
    this.fallers.push(f);
  }

  // Kapı: statik Zone gövde + karo başına image. 6 kareli doku: 0-2 kapalı (üst/orta/alt), 3-5 açık.
  makeDoor(o) {
    const h = Number(o.h) || 3;
    const x = o.x * T, y = o.y * T;
    const z = this.add.zone(x, y, T, h * T).setOrigin(0, 0);
    this.physics.add.existing(z, true);
    const n = frameCount(this, TEX.door);
    const imgs = [];
    for (let k = 0; k < h; k++) {
      const fr = n >= 6 ? (h === 1 ? 1 : k === 0 ? 0 : k === h - 1 ? 2 : 1) : 0;
      imgs.push(this.add.image(x, y + k * T, TEX.door, fr).setOrigin(0, 0).setDepth(4));
    }
    this.doors.push({ ts: z, imgs, n, button: o.button, openUntil: 0, total: 0, open: false, x, y, h: h * T });
  }

  setDoorVisual(d, open) {
    d.imgs.forEach((im, k) => {
      if (d.n >= 6) { const base = d.imgs.length === 1 ? 1 : k === 0 ? 0 : k === d.imgs.length - 1 ? 2 : 1; im.setFrame(base + (open ? 3 : 0)); }
      else if (d.n >= 2) im.setFrame(open ? 1 : 0);
      else im.setAlpha(open ? 0.2 : 1);
    });
  }

  makeSign(o) {
    const x = o.x * T + 8, bot = (o.y + 1) * T;
    this.add.sprite(x, bot, TEX.sign).setOrigin(0.5, 1).setDepth(1);
    // Yazı dünyada değil HUD'da gösterilir (alttaki dokunmatik butonların arkasında kalmasın):
    // oyuncu tabelaya ~4 karo yaklaşınca üstte belirir.
    if (o.text) (this.signs ||= []).push({ x, text: String(o.text) });
  }

  // HUD'un okuduğu: yakındaki tabelanın yazısı (yoksa null)
  get signText() {
    if (!this.signs || !this.player) return null;
    const px = this.player.cx;
    for (const sg of this.signs) if (Math.abs(sg.x - px) < 4 * T) return sg.text;
    return null;
  }

  makeChaser(o) {
    const scale = 3;
    const s = this.add.sprite(0, 0, TEX.chaser).setOrigin(1, 0.5).setScale(scale).setDepth(25);
    playLoop(s, TEX.chaser);
    this.chaser = {
      sprite: s, delay: Number(o.startDelayMs ?? 1500), speed: Number(o.speed) || 95, t: 0,
      x: this.spawn.x - 10 * T,
    };
  }

  createPlayer() {
    this.respawnPt = { ...this.spawn };
    const p = this.player = new Player(this, this.spawn.x, this.spawn.y, {
      frames: playerFrames(this, getSkin()), blaster: this.blaster, doubleJump: this.doubleJump,
    });
    p.onJump = (dbl) => {
      sfx(dbl ? 'djump' : 'jump');
      bus.emit('stat', { type: 'jump', n: 1 });
      if (dbl) this.puff.explode(6, p.cx, p.bottom);
      else this.dust.explode(4, p.cx, p.bottom);
    };
    p.onLand = (hard) => { if (hard) this.dust.explode(7, p.cx, p.bottom); };
    if (this.chaser) this.chaser.x = this.spawn.x - 10 * T;
  }

  createColliders() {
    const pz = this.player.zone;
    const add = this.physics.add;
    const alive = (e) => !e.dead;
    const doorObjs = this.doors.map((d) => d.ts);
    const moverObjs = this.movers.map((m) => m.ts);
    const fallerObjs = this.fallers.map((f) => f.ts);

    add.collider(pz, this.ground);
    add.collider(pz, this.plat);
    add.collider(pz, this.crates, (p, c) => {
      if (p.body.touching.up && c.body.touching.down) this.breakCrate(c);
    });
    if (doorObjs.length) add.collider(pz, doorObjs);
    if (moverObjs.length) add.collider(pz, moverObjs);
    if (fallerObjs.length) {
      add.collider(pz, fallerObjs, (p, f) => { if (p.body.touching.down && f.faller.state === 'idle') { f.faller.state = 'shake'; f.faller.t = 0; } });
    }
    add.overlap(pz, this.enemies, (p, e) => this.onEnemyTouch(e), (p, e) => alive(e));

    add.collider(this.enemies, this.ground, null, alive);
    add.collider(this.enemies, this.plat, null, alive);
    add.collider(this.enemies, this.crates, null, alive);
    if (doorObjs.length) add.collider(this.enemies, doorObjs, null, alive);

    add.collider(this.bullets, this.ground, (b) => this.bulletHit(b));
    add.collider(this.bullets, this.crates, (b, c) => { this.bulletHit(b); this.breakCrate(c); });
    if (doorObjs.length) add.collider(this.bullets, doorObjs, (b) => this.bulletHit(b));
    add.overlap(this.bullets, this.enemies, (b, e) => {
      if (!b.active) return;
      this.bulletHit(b);
      this.killEnemy(e, b.body.velocity.x > 0 ? 1 : -1, 'shot');
    }, (b, e) => alive(e));

    add.collider(this.loose, this.ground);
    add.collider(this.loose, this.plat);
    add.collider(this.loose, this.crates);
    add.overlap(pz, this.loose, (p, c) => {
      if (!c.active || this.now < c.readyAt) return;
      c.disableBody(true, true);
      this.collectCoin(c.x, c.y);
    });
  }

  // Kamera: kendi yumuşak takibimiz. Kaydırma değeri cihaz pikselinin tam katına yuvarlanır; sprite'lar
  // yuvarlanmaz (roundPixels kapalı). Böylece oyuncu ile kamera arasındaki fark titremez, karolar arası çizgi oluşmaz.
  setupCamera() {
    const cam = this.cameras.main;
    this.applyZoom();
    cam.setBounds(0, 0, this.worldW, this.worldH);
    cam.setRoundPixels(false);
    this.look = 24;
    this.camT = { x: this.player.cx + this.look, y: this.player.bottom - 24 };
    this.snapCamera();
  }

  // Kamerayı hedefe ışınlar (başlangıç, yeniden doğuş, yeniden boyutlandırma).
  snapCamera() {
    this.camX = this.cameras.main.clampX(this.camT.x - RES.devW / 2);
    this.camY = this.cameras.main.clampY(this.camT.y - RES.devH / 2);
    this.applyCamera();
  }

  // Hedefe doğru yumuşatma (eski startFollow lerp 0.15 / 0.1 @60 Hz). Fizik adımıyla aynı ritimde ilerler:
  // oyuncu bu karede kaç adım attıysa kamera da o kadar adım atar, kare süresi dalgalansa da fark titremez.
  followCamera() {
    const cam = this.cameras.main;
    const n = Math.min(4, this.physics.world.stepsLastFrame ?? 1);
    for (let i = 0; i < n; i++) {
      this.camX += (this.camT.x - RES.devW / 2 - this.camX) * 0.15;
      this.camY += (this.camT.y - RES.devH / 2 - this.camY) * 0.1;
    }
    this.camX = cam.clampX(this.camX);
    this.camY = cam.clampY(this.camY);
    this.applyCamera();
  }

  applyCamera() {
    const cam = this.cameras.main, z = RES.gameZoom;
    const ox = (RES.devW / 2) * (1 - 1 / z), oy = (RES.devH / 2) * (1 - 1 / z);
    cam.setScroll(Math.round((this.camX + ox) * z) / z - ox, Math.round((this.camY + oy) * z) / z - oy);
    this.updateBackground();
  }

  // ---------- Döngü ----------
  update(time, delta) {
    this.now = time;
    this.frame++;
    const dt = Math.min(delta, 50) / 1000;
    const p = this.player;
    if (this.finished) return;
    if (this.hudScene?.sys.isActive()) this.hudScene.poll?.();
    if (!this.respawning) this.timeMs += delta;

    p.update(time, dt);
    if (p.onGround && !this.respawning && time - (this.sonKayit || 0) > 100) { this.sonKayit = time; this.gecmis.push({ t: time, x: p.cx, y: p.bottom }); if (this.gecmis.length > 10) this.gecmis.shift(); }
    this.handleFire(time);
    this.updateEnemies(time, dt);
    this.updateMovers(dt);
    this.updateFallers(dt);
    this.updateDoors(time);
    this.updateBullets(delta);
    if (!this.respawning) this.checkItems(time);
    this.updateChaser(dt);
    if (this.finished) return;

    if (!this.respawning && p.b.y > this.worldH + 8) this.die('fell');
    if (this.mode === 'timed' && this.timeLimit > 0 && this.timeMs >= this.timeLimit * 1000) {
      this.fail('dead', { timeout: true });
      return;
    }
    p.syncVisual(time, dt);
    this.hayaletGuncelle();
    for (const fl of this.flashes) if (fl.visible && time > fl.until) fl.setVisible(false);

    const vx = p.b.velocity.x;
    const want = Math.abs(vx) > 20 ? Math.sign(vx) * 44 : p.facing * 24;
    this.look += (want - this.look) * Math.min(1, dt * 3);
    this.camT.x = p.cx + this.look;
    // Dikey takip: yerdeyken ayak hizası; havadayken küçük zıplamalarda kamera oynamasın, sınırı aşınca izlesin
    const py = p.bottom - 24;
    if (p.onGround) this.camT.y = py;
    else this.camT.y = Phaser.Math.Clamp(this.camT.y, py - 40, py + 56);
    this.followCamera();
  }

  handleFire(time) {
    if (!this.blaster || this.respawning) return;
    if (ctl.fireAt > this.lastFireSeen) this.pendingFire = ctl.fireAt;
    this.lastFireSeen = ctl.fireAt;
    if ((time - this.pendingFire < 160 || ctl.fire) && time - this.lastFire >= FIRE_CD) {
      this.pendingFire = -1e9;
      this.lastFire = time;
      this.shoot();
    }
  }

  shoot() {
    const p = this.player, dir = p.facing;
    const x = p.cx + dir * 9, y = p.bottom - 6;
    const b = this.bullets.get(x, y, 'kenney', 44);
    if (!b) return;
    b.enableBody(true, x, y, true, true);
    b.setFrame(44).setFlipX(dir < 0).setDepth(18);
    b.body.setAllowGravity(false);
    b.body.setSize(8, 4);
    b.setVelocity(dir * BULLET_SPEED, 0);
    b.life = 650;
    this.flash(x + dir * 2, y, dir);
    p.b.velocity.x -= dir * 40;
    p.sx = 0.85; p.sy = 1.1;
    sfx('shoot');
    bus.emit('stat', { type: 'shoot', n: 1 });
  }

  flash(x, y, dir) {
    let f = this.flashes.find((s) => !s.visible);
    if (!f) { f = this.add.image(0, 0, 'kenney', 43).setDepth(18); this.flashes.push(f); }
    f.setPosition(x, y).setFlipX(dir > 0).setVisible(true);
    f.until = this.now + 60;
  }

  bulletHit(b) {
    if (!b.active) return;
    const dir = b.body.velocity.x >= 0 ? 1 : -1;
    this.flash(b.x, b.y, -dir);
    b.disableBody(true, true);
  }

  updateBullets(delta) {
    const cam = this.cameras.main;
    for (const b of this.bullets.getChildren()) {
      if (!b.active) continue;
      b.life -= delta;
      const v = cam.worldView;
      if (b.life <= 0 || b.x < v.x - 16 || b.x > v.right + 16) b.disableBody(true, true);
    }
  }

  updateEnemies(time, dt) {
    const cam = this.cameras.main;
    const L = cam.worldView.x - 120, R = cam.worldView.right + 120;
    const t = time / 1000;
    for (const e of this.enemies.getChildren()) {
      if (!e.active || e.dead) continue;
      const b = e.body;
      const near = e.x > L && e.x < R;
      if (!near) { b.setVelocityX(0); if (e.kind !== 'grub') b.setVelocityY(0); continue; }
      if (e.kind === 'grub') {
        if (b.blocked.left) e.dir = 1; else if (b.blocked.right) e.dir = -1;
        else if (b.blocked.down) {
          const tx = Math.floor((b.center.x + e.dir * 7) / T), ty = Math.floor((b.bottom + 2) / T);
          if (!this.floorAt(tx, ty)) e.dir = -e.dir;
        }
        b.setVelocityX(e.dir * 25);
      } else if (e.kind === 'bee') {
        if (b.blocked.left || e.x < e.ox - 3 * T) e.dir = 1;
        else if (b.blocked.right || e.x > e.ox + 3 * T) e.dir = -1;
        b.setVelocityX(e.dir * 42);
        b.setVelocityY(((e.oy + Math.sin(t * 3 + e.phase) * 3) - e.y) * 8);
      } else {
        b.setVelocityX((e.ox - e.x) * 4);
        b.setVelocityY(((e.oy + Math.sin(t * 2 + e.phase) * 22) - e.y) * 8);
        e.dir = this.player.cx < e.x ? -1 : 1;
      }
      e.setFlipX(e.dir < 0);
    }
  }

  onEnemyTouch(e) {
    if (e.dead || this.finished || this.respawning) return;
    const pb = this.player.b, eb = e.body;
    const stompable = e.kind === 'grub' || e.kind === 'bee';
    if (stompable && pb.velocity.y > 10 && pb.bottom - eb.top <= Math.max(7, pb.velocity.y / 50 + 3)) {
      this.killEnemy(e, 0, 'stomp');
      this.player.bounce(this.now, ctl.jump ? STOMP_VEL_HELD : STOMP_VEL, ctl.jump);
      bus.emit('stat', { type: 'stomp', n: 1, enemy: e.kind });
      sfx('stomp');
      buzz(false);
      return;
    }
    this.hurt(e.x);
  }

  killEnemy(e, dir, how) {
    if (e.dead) return;
    e.dead = true;
    e.anims.stop();
    e.setFlipY(true);
    const b = e.body;
    b.checkCollision.none = true;
    b.setAllowGravity(true);
    b.setGravityY(PHYS.gravity);
    b.setCollideWorldBounds(false);
    b.setVelocity(dir * 50, how === 'stomp' ? -60 : -150);
    if (how === 'stomp') e.setScale(1.3, 0.6);
    this.puff.explode(8, e.x, e.y);
    this.kills++;
    bus.emit('stat', { type: 'kill', n: 1, enemy: e.kind });
    sfx('hit');
    this.time.delayedCall(1200, () => e.disableBody(true, true));
  }

  hurt(fromX) {
    const p = this.player;
    if (this.now < p.invulnUntil || this.finished || this.respawning) return;
    this.lives--;
    this.damageTaken++;
    sfx('hurt');
    buzz(true);
    this.shake(180, 0.012);
    if (this.lives <= 0) { this.fail('dead'); return; }
    const dir = p.cx < fromX ? -1 : 1;
    p.b.setVelocity(dir * 170, -200);
    p.lockUntil = this.now + 220;
    p.invulnUntil = this.now + 1300;
    p.jumping = true; p.cuttable = false;
    p.sx = 1.3; p.sy = 0.7;
  }

  die(reason) {
    if (this.respawning || this.finished) return;
    this.deaths++;
    this.lives--;
    bus.emit('stat', { type: 'death', n: 1 });
    sfx(reason === 'fell' ? 'fall' : 'hurt');
    buzz(true);
    if (this.lives <= 0) { this.fail(reason); return; }
    this.respawning = true;
    const p = this.player;
    p.frozen = true;
    p.b.setVelocity(0, 0);
    p.b.enable = false;
    if (reason !== 'fell') { this.puff.explode(10, p.cx, p.bottom - 6); this.shake(150, 0.01); }
    p.sprite.setVisible(false);
    const cam = this.cameras.main;
    this.time.delayedCall(220, () => cam.fadeOut(140, 252, 223, 205));
    this.time.delayedCall(380, () => {
      const r = this.respawnPt;
      p.b.enable = true;
      p.b.reset(r.x, r.y - BODY_H / 2);
      p.frozen = false;
      p.jumping = false; p.doubleUsed = false; p.cuttable = false;
      p.facing = 1;
      p.invulnUntil = this.now + 1000;
      p.sprite.setVisible(true);
      this.look = 24;
      this.camT.x = r.x + this.look;
      this.camT.y = r.y - 24;
      this.snapCamera();
      if (this.chaser) { this.chaser.x = r.x - 10 * T; this.chaser.t = 0; }
      this.respawning = false;
      cam.fadeIn(180, 252, 223, 205);
    });
  }

  // ---------- Nesneler ----------
  checkItems(time) {
    const pb = this.player.b;
    const L = pb.x, R = pb.right, Tp = pb.y, B = pb.bottom;
    const pcx = (L + R) / 2, pcy = (Tp + B) / 2, phw = (R - L) / 2, phh = (B - Tp) / 2;
    const c0 = Math.floor(L / T) - 1, c1 = Math.floor(R / T) + 1;
    for (let c = c0; c <= c1; c++) {
      const list = this.itemCols.get(c);
      if (!list) continue;
      for (const it of list) {
        if (!it.alive || it.seen === this.frame) continue;
        it.seen = this.frame;
        if (Math.abs(it.x - pcx) < it.hw + phw && Math.abs(it.y - pcy) < it.hh + phh) this.onItem(it, time);
        if (this.finished || this.respawning) return;
      }
    }
  }

  onItem(it, time) {
    const p = this.player;
    switch (it.kind) {
      case 'coin':
        it.alive = false;
        this.collectCoin(it.x, it.y, it.sprite);
        break;
      case 'gem':
        it.alive = false;
        this.gems.add(it.idx);
        sfx('gem');
        buzz(false);
        bus.emit('stat', { type: 'gem', n: 1 });
        this.sparkle.explode(12, it.x, it.y);
        this.tweens.killTweensOf(it.sprite);
        this.tweens.add({ targets: it.sprite, y: it.y - 18, scale: 1.6, alpha: 0, duration: 450, onComplete: () => it.sprite.setVisible(false) });
        break;
      case 'heart':
        if (this.lives >= this.maxLives) break;
        it.alive = false;
        this.lives++;
        sfx('heart');
        this.tweens.killTweensOf(it.sprite);
        this.tweens.add({ targets: it.sprite, y: it.y - 14, alpha: 0, duration: 350, onComplete: () => it.sprite.setVisible(false) });
        break;
      case 'spike':
        this.die('dead');
        break;
      case 'spring':
        if (p.b.velocity.y < -10) break;
        p.bounce(time, SPRING_VEL, false);
        sfx('spring');
        if (frameCount(this, TEX.spring) > 1) {
          it.sprite.setFrame(1);
          this.time.delayedCall(220, () => it.sprite.setFrame(0));
        } else {
          this.tweens.add({ targets: it.sprite, scaleY: 0.6, duration: 70, yoyo: true });
        }
        break;
      case 'checkpoint':
        if (it.on) break;
        for (const c of this.checkpoints) if (c.on) { c.on = false; c.sprite.setAlpha(0.7).setFrame(0); }
        it.on = true;
        this.respawnPt = { x: it.gx, y: it.gy };
        it.sprite.setAlpha(1);
        if (frameCount(this, TEX.checkpoint) > 1) it.sprite.setFrame(1);
        this.tweens.add({ targets: it.sprite, scaleX: 1.3, scaleY: 1.3, duration: 120, yoyo: true });
        this.sparkle.explode(10, it.x, it.y - 6);
        sfx('checkpoint');
        break;
      case 'finish':
        this.complete();
        break;
      case 'button':
        this.pressButton(it.btn, time);
        break;
      default: break;
    }
  }

  collectCoin(x, y, sprite) {
    this.coins++;
    sfx('coin');
    bus.emit('stat', { type: 'coin', n: 1 });
    this.sparkle.explode(4, x, y);
    if (sprite) {
      this.tweens.add({ targets: sprite, y: y - 14, alpha: 0, duration: 260, onComplete: () => sprite.setVisible(false) });
    }
  }

  breakCrate(c) {
    if (!c.active) return;
    c.disableBody(true, true);
    this.puff.explode(14, c.x, c.y);
    sfx('break');
    for (let i = 0; i < CRATE_COINS; i++) {
      const s = this.loose.get(c.x, c.y - 4, TEX.coin);
      if (!s) { this.coins++; continue; }
      s.enableBody(true, c.x, c.y - 4, true, true);
      s.setDepth(5).setAlpha(1);
      playLoop(s, TEX.coin);
      s.body.setSize(10, 10);
      s.body.setGravityY(700);
      s.body.setBounce(0.45, 0.45);
      s.body.setDrag(60, 0);
      s.body.setCollideWorldBounds(true);
      s.setVelocity((i - 1) * 45 + this.rng.between(-10, 10), -170 - this.rng.between(0, 40));
      s.readyAt = this.now + 250;
    }
  }

  pressButton(btn, time) {
    let linked = false;
    for (const d of this.doors) {
      if (d.button !== btn.id) continue;
      d.openUntil = time + btn.duration;
      d.total = btn.duration;
      linked = true;
    }
    if (!btn.down) {
      btn.down = true;
      if (frameCount(this, TEX.button) > 1) btn.sprite.setFrame(1); else btn.sprite.setScale(1, 0.5);
      sfx('button');
      buzz(false);
      bus.emit('stat', { type: 'button', n: 1 });
    }
    btn.pressedAt = time;
    if (!linked) btn.pressedAt = time;
  }

  updateDoors(time) {
    const g = this.fxg;
    g.clear();
    let info = null;
    for (const d of this.doors) {
      const open = time < d.openUntil;
      if (open !== d.open) {
        d.open = open;
        d.ts.body.enable = !open;
        this.setDoorVisual(d, open);
        sfx('door');
        if (!open) this.pushOutOfDoor(d);
      }
      if (open) {
        const rem = d.openUntil - time;
        const frac = Phaser.Math.Clamp(rem / d.total, 0, 1);
        g.fillStyle(0x434a5f, 0.85).fillRect(d.x - 4, d.y - 7, 24, 4);
        g.fillStyle(frac < 0.3 ? 0xdc3439 : 0xb6d53c, 1).fillRect(d.x - 3, d.y - 6, Math.max(1, Math.round(22 * frac)), 2);
        if (!info || rem > info.remaining) info = { remaining: rem, total: d.total };
      }
    }
    this.doorInfo = info;
    for (const btn of this.buttons) {
      if (!btn.down) continue;
      const linkedOpen = this.doors.some((d) => d.button === btn.id && time < d.openUntil);
      if (!linkedOpen && time - (btn.pressedAt || 0) > 150) {
        btn.down = false;
        if (frameCount(this, TEX.button) > 1) btn.sprite.setFrame(0); else btn.sprite.setScale(1, 1);
      }
    }
  }

  pushOutOfDoor(d) {
    const pb = this.player.b;
    if (pb.right <= d.x || pb.x >= d.x + T || pb.bottom <= d.y || pb.y >= d.y + d.h) return;
    const cy = pb.y + pb.halfHeight;
    const leftX = d.x - pb.halfWidth - 0.5, rightX = d.x + T + pb.halfWidth + 0.5;
    const tyc = Math.floor(cy / T);
    const leftFree = !this.solidOOB(Math.floor(leftX / T), tyc);
    const rightFree = !this.solidOOB(Math.floor(rightX / T), tyc);
    let toLeft = pb.center.x < d.x + T / 2;
    if (toLeft && !leftFree && rightFree) toLeft = false;
    else if (!toLeft && !rightFree && leftFree) toLeft = true;
    pb.reset(toLeft ? leftX : rightX, cy);
  }

  updateMovers(dt) {
    for (const m of this.movers) {
      this.syncPlatform(m.ts);
      if (m.L <= 0) continue;
      m.t += dt;
      let s = (m.t * m.speed) % (2 * m.L);
      if (s > m.L) s = 2 * m.L - s;
      let seg = m.segs[0];
      for (const sg of m.segs) if (s >= sg.s0) seg = sg;
      const k = seg.d ? Phaser.Math.Clamp((s - seg.s0) / seg.d, 0, 1) : 0;
      const tx = seg.a.x + (seg.b.x - seg.a.x) * k, ty = seg.a.y + (seg.b.y - seg.a.y) * k;
      const b = m.ts.body;
      const max = m.speed * 3;
      b.setVelocity(Phaser.Math.Clamp((tx - b.x) * 60, -max, max), Phaser.Math.Clamp((ty - b.y) * 60, -max, max));
    }
  }

  updateFallers(dt) {
    for (const f of this.fallers) {
      const b = f.ts.body;
      let ox = 0;
      if (f.state === 'shake') {
        f.t += dt;
        ox = Math.floor(f.t * 30) % 2 ? 1 : -1;
        if (f.t >= 0.5) { f.state = 'fall'; f.t = 0; f.vy = 0; ox = 0; }
      } else if (f.state === 'fall') {
        f.t += dt;
        f.vy = Math.min(f.vy + 700 * dt, 360);
        b.setVelocityY(f.vy);
        if (b.y > this.worldH + 32 && b.enable) {
          b.setVelocity(0, 0); b.enable = false;
          f.ts.imgs.forEach((im) => im.setVisible(false));
        }
        if (f.t >= 3) {
          f.state = 'idle';
          b.enable = true;
          b.reset(f.x0, f.y0);
          b.setVelocity(0, 0);
          f.ts.imgs.forEach((im) => im.setVisible(true).setAlpha(0));
          this.tweens.add({ targets: f.ts.imgs, alpha: 1, duration: 250 });
        }
      }
      this.syncPlatform(f.ts, ox);
    }
  }

  updateChaser(dt) {
    const c = this.chaser;
    if (!c || this.respawning) return;
    const cam = this.cameras.main;
    c.t += dt * 1000;
    if (c.t >= c.delay) c.x += c.speed * dt;
    const v = cam.worldView;
    c.x = Math.max(c.x, v.x - 70);
    // Görsel: canavar gerideyken bile ekranın solundan bir parçası hep görünsün (baskı hissi); tehlike çizgisi c.x
    c.sprite.setPosition(Math.round(Math.max(c.x, v.x + 30)), Math.round(v.y + v.height * 0.52 + Math.sin(c.t / 180) * 3));
    this.chaserDist = (this.player.b.x - c.x) / T;
    if (this.player.b.x < c.x - 10) this.fail('caught');
  }

  // ---------- Hayalet (kayıt + yarış) ----------
  kurHayalet() {
    this.kayit = new Kayit();
    this.rakip = null;
    const r = this.rakipVeri;
    if (!r) return;
    const h = coz(r.veri);
    if (!h) return;
    const f = playerFrames(this, r.karakter);
    const spr = this.add.sprite(h.x[0], h.y[0], f.key, f.f[3]).setOrigin(0.5, 1).setAlpha(0.45).setDepth(19);
    const etiket = this.add.text(h.x[0], h.y[0] - 26, r.ad || '', { fontFamily: '"Tiny5"', fontSize: '8px', color: '#434A5F', backgroundColor: 'rgba(255,239,227,0.7)', padding: { x: 2, y: 1 } })
      .setOrigin(0.5, 1).setDepth(19).setAlpha(0.9);
    this.rakip = { ...r, h, f, spr, etiket, izle: new FarkIzleyici(h), o: {} };
    this.fark = 0; this.farkIlk = true;
  }
  hayaletGuncelle() {
    if (SADE) return; // sade sürümde hayalet kaydı/yarışı yok
    const p = this.player;
    if (!this.respawning) {
      // Her ORNEK_MS'de bir örnek (= 2 fizik adımı): sayı timeMs'den türer, böylece başlık (n) ile süre tutarlı kalır
      const hedef = Math.floor(this.timeMs / ORNEK_MS);
      if (this.kayit.n < hedef) {
        const idx = Math.max(0, this.pfIndex(p.sprite.frame.name));
        while (this.kayit.n < hedef && !this.kayit.tasti) this.kayit.ekle(p.cx, p.bottom, idx, p.facing);
      }
    }
    const r = this.rakip;
    if (!r) return;
    // Hayaletin koşusu bitince yerinde donup kalmasın: yavaşça solup kaybolur
    if (r.solus) { if (r.spr?.active) r.etiket.setPosition(Math.round(r.spr.x), Math.round(r.spr.y) - 24); return; }
    if (this.timeMs > r.h.n * ORNEK_MS + 150) {
      r.solus = true;
      this.tweens.add({ targets: [r.spr, r.etiket], alpha: 0, duration: 1400, ease: 'Sine.easeIn', onComplete: () => { r.spr.destroy(); r.etiket.destroy(); } });
      return;
    }
    const o = ornekAl(r.h, this.timeMs, r.o);
    r.spr.setPosition(Math.round(o.x), Math.round(o.y)).setFlipX(o.yon < 0).setFrame(r.f.f[Math.min(4, o.kare)] ?? r.f.f[3]);
    r.etiket.setPosition(Math.round(o.x), Math.round(o.y) - 24);
    const f = r.izle.fark(this.timeMs, p.cx, p.bottom);
    this.fark = this.farkIlk ? f : this.fark + (f - this.fark) * 0.12;
    this.farkIlk = false;
  }
  // Oyuncu dokusundaki kare adı → 0..4 dizin (kenney yedeğinde f dizisinin sırası)
  pfIndex(ad) { const i = this.player.pf.f.indexOf(ad); return i < 0 ? 3 : i; }

  // ---------- Bitiş ----------
  basePayload() {
    return {
      levelId: this.levelId, coins: this.coins, coinsTotal: this.coinsTotal,
      gems: [...this.gems].sort((a, b) => a - b), gemsTotal: this.gemsTotal, kills: this.kills,
      timeMs: Math.round(this.timeMs), deaths: this.deaths, damageTaken: this.damageTaken,
      rakipVeri: this.rakipVeri || undefined, // Tekrar'da aynı hayaletle yarış sürsün
    };
  }

  complete() {
    if (this.finished) return;
    this.finished = true;
    const payload = this.basePayload();
    // Hayalet: önce yerelde sakla (kişisel en iyiyse); sunucuya bölüm raporundan SONRA gider (sunucu.js kuyruğu)
    if (!SADE) try { hayaletBitir(this.levelId, payload.timeMs, this.kayit); } catch (e) { console.warn('hayalet kaydedilemedi', e); }
    if (this.rakip) { payload.yaris = { kimlik: this.rakip.kimlik, ad: this.rakip.ad, sureMs: this.rakip.sureMs, karakter: this.rakip.karakter } }
    bus.emit('level:complete', payload);
    sfx('win');
    buzz(false);
    this.physics.pause();
    const s = this.player.sprite;
    s.setAlpha(1);
    this.sparkle.explode(20, this.player.cx, this.player.bottom - 10);
    this.tweens.add({ targets: s, y: s.y - 14, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
    this.time.delayedCall(950, () => this.goResult(payload));
  }

  // Tüm canlar bitti: "Devam Et" penceresi (zaman aşımı hariç). Vazgeçilirse ya da pencere yoksa gerçek başarısızlık.
  fail(reason, extra = {}) {
    if (this.finished) return;
    if (!extra.timeout && this.scene.manager.keys.Devam) { this.devamTeklif(reason); return; }
    this.failSon(reason, extra);
  }

  devamTeklif(reason) {
    this.finished = true; this.devamBekle = true;
    sfx('lose');
    this.physics.pause();
    this.player.frozen = true;
    this.player.sprite.setAlpha(1).setVisible(true).setFlipY(true);
    const s = devamSecenekleri({ sayi: this.devamSayisi, reklam: this.devamReklam });
    this.scene.launch('Devam', { g: this, sayi: this.devamSayisi, reklam: s.reklam, reklamKullanildi: this.devamReklam, reason });
    this.devamNeden = reason;
  }

  // Devam Et: son sağlam konumda (kontrol noktasında değil), tam canla, kısa dokunulmazlıkla
  devamEt(yontem) {
    if (!this.devamBekle) return;
    this.devamBekle = false; this.devamSayisi++;
    if (yontem === 'reklam') this.devamReklam = true;
    const p = this.player;
    const eski = this.gecmis.filter((g) => this.now - g.t >= 450);
    const r = eski.length ? eski[eski.length - 1] : (this.gecmis[0] || this.respawnPt);
    this.lives = this.maxLives;
    this.finished = false; this.respawning = false;
    p.sprite.setFlipY(false).setVisible(true);
    p.frozen = false; p.b.enable = true;
    p.b.reset(r.x, r.y - BODY_H / 2);
    p.b.setVelocity(0, 0);
    p.jumping = false; p.doubleUsed = false; p.cuttable = false;
    p.invulnUntil = this.now + 2500;
    this.look = 24; this.camT.x = r.x + this.look; this.camT.y = r.y - 24;
    this.snapCamera();
    if (this.chaser) { this.chaser.x = Math.min(this.chaser.x, r.x - 12 * T); this.chaser.t = 0; }
    this.physics.resume();
    this.cameras.main.fadeIn(160, 252, 223, 205);
  }
  devamVazgec() {
    if (!this.devamBekle) return;
    this.devamBekle = false;
    this.finished = false;
    this.failSon(this.devamNeden || 'dead', {});
  }

  failSon(reason, extra = {}) {
    if (this.finished) return;
    this.finished = true;
    const payload = this.basePayload();
    bus.emit('level:fail', { levelId: this.levelId, reason, coins: this.coins, timeMs: payload.timeMs, ...extra });
    sfx('lose');
    this.physics.pause();
    const s = this.player.sprite;
    s.setAlpha(1).setVisible(true).setFlipY(true);
    this.tweens.add({ targets: s, y: s.y - 24, duration: 250, ease: 'Quad.easeOut', yoyo: false,
      onComplete: () => this.tweens.add({ targets: s, y: s.y + 300, duration: 700, ease: 'Quad.easeIn' }) });
    this.time.delayedCall(1150, () => this.goResult({ ...payload, reason, failed: true, ...extra }));
  }

  goResult(p) {
    this.scene.stop('Hud');
    if (this.scene.manager.keys.Result) { this.scene.start('Result', p); return; }
    const n = p.failed ? this.levelId : (nextLevelId(this.levelId) ?? levelIds()[0]);
    this.scene.restart({ levelId: n });
  }
}
