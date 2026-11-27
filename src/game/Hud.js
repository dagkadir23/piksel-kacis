// Oyun içi arayüz (Game'in üstünde paralel sahne): dokunmatik butonlar, klavye, üst şerit, duraklat.
// Kontrol durumu input.js → ctl üzerinden Game'e aktarılır; Game her karede poll() çağırır.
import Phaser from 'phaser';
import { ctl, resetCtl } from './input.js';
import { unlockAudio, sfx } from './sfx.js';
import { TEX } from './assets.js';
import { RES, fitUiCamera, mantiksal } from '../res.js';
import { farkMetni } from '../meta/hayalet.js';

const FONT = '"Tiny5"';
const DARK = 0x434a5f, DARK_S = '#434A5F', RED_S = '#DC3439';
const TXT = (size, color = DARK_S, bold = false) => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'normal' });
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export class Hud extends Phaser.Scene {
  constructor() { super('Hud'); }

  init(data) { this.initData = data || {}; }

  create() {
    this.g = this.scene.get('Game');
    // Tuval cihaz pikselinde; Hud mantıksal RES.w × RES.h alanında çizilir (kamera zoom'u ile oturur)
    fitUiCamera(this);
    this.W = RES.w; this.H = RES.h; this.resKey = RES.key;
    this.paused = false;
    this.zones = new Map();
    this.pressed = { left: false, right: false, jump: false, fire: false };
    this.last = {};
    this.icon = (name, fallback) => (this.textures.exists(name) ? name : fallback);

    this.buildTop();
    this.buildControls();
    this.buildPause();
    if (!this.initData.noIntro) this.showIntro();

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,SPACE,X,J,Z');
    this.input.keyboard.on('keydown', this.onKey, this);
    this.input.on('pointerdown', this.onPointerDown, this);
    this.game.events.on('hidden', this.onHidden, this);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => {
      this.game.events.off('hidden', this.onHidden, this);
      this.scale.off('resize', this.onResize, this);
      resetCtl();
    });
    if (this.g?.sys.isPaused()) this.openPause(true);
  }

  // ---------- Üst şerit ----------
  buildTop() {
    const W = this.W;
    this.add.rectangle(0, 0, W, 24, 0xfcdfcd, 0.55).setOrigin(0, 0);
    this.hearts = [0, 1, 2].map((i) => this.add.image(12 + i * 14, 12, this.icon('icon-heart', TEX.heart), 0));
    let x = 12 + 3 * 14 + 6;
    this.add.image(x, 12, this.icon('icon-coin', TEX.coin), 0);
    this.coinText = this.add.text(x + 9, 12, '0', TXT(13, DARK_S, true)).setOrigin(0, 0.5);
    x += 46;
    this.gemSlots = [0, 1, 2].map((i) => this.add.image(x + i * 14, 12, this.icon('icon-gem', TEX.gem), 0).setAlpha(0.25));
    this.timeText = this.add.text(W - 34, 12, '0:00', TXT(13, DARK_S, true)).setOrigin(1, 0.5);
    this.titleText = this.add.text(W / 2, 12, '', TXT(11)).setOrigin(0.5, 0.5).setAlpha(0.8);
    const lv = this.g?.level;
    if (lv) this.titleText.setText(`${lv.id}. ${lv.name || ''}`.trim());
    // Duraklat butonu (geniş dokunma alanı)
    const pg = this.add.graphics();
    pg.fillStyle(0xffefe3, 0.9).fillRoundedRect(W - 26, 3, 20, 18, 4);
    pg.lineStyle(1, DARK, 0.8).strokeRoundedRect(W - 26, 3, 20, 18, 4);
    if (this.textures.exists('icon-pause')) this.add.image(W - 16, 12, 'icon-pause');
    else pg.fillStyle(DARK, 1).fillRect(W - 21, 7, 3, 10).fillRect(W - 14, 7, 3, 10);
    this.add.zone(W - 22, 14, 48, 34).setInteractive().on('pointerdown', () => { unlockAudio(); this.openPause(); });

    // Hayalet yarışı: canlı süre farkı (sağ üst, süre sayacının altı)
    this.farkText = this.add.text(W - 8, 31, '', TXT(12, DARK_S, true)).setOrigin(1, 0.5).setVisible(false);
    // Kovalama mesafesi
    this.chaseBar = this.add.graphics().setVisible(false);
    this.chaseText = this.add.text(W / 2, 32, '', TXT(10, DARK_S, true)).setOrigin(0.5, 0.5).setVisible(false);
    // Kapı geri sayımı
    this.doorBar = this.add.graphics().setVisible(false);
    this.doorText = this.add.text(W / 2, 50, '', TXT(10, DARK_S, true)).setOrigin(0.5, 0.5).setVisible(false);
    // Tabela ipucu: üst ortada, kovalama/kapı çubuklarının altında
    this.signText = this.add.text(W / 2, 80, '', { ...TXT(12, DARK_S), backgroundColor: '#FFEFE3', padding: { x: 6, y: 3 }, align: 'center', wordWrap: { width: W * 0.6 } })
      .setOrigin(0.5, 0.5).setVisible(false);
  }

  // ---------- Dokunmatik butonlar ----------
  buildControls() {
    const W = this.W, H = this.H;
    const rA = 25;
    this.btn = {
      left: { x: 14 + rA, y: H - 14 - rA, r: rA },
      right: { x: 14 + rA * 3 + 16, y: H - 14 - rA, r: rA },
      jump: { x: W - 14 - 32, y: H - 14 - 32, r: 32 },
      fire: { x: W - 14 - 64 - 14 - 24, y: H - 12 - 24, r: 24 },
    };
    this.ctrlG = this.add.graphics();
    // C'nin ikonları varsa onları kullan (2× ölçek), yoksa üçgenler çizilir.
    this.ctrlIcons = {};
    const iconKeys = { left: 'icon-left', right: 'icon-right', jump: 'icon-jump', fire: 'icon-fire' };
    for (const [k, key] of Object.entries(iconKeys)) {
      if (!this.textures.exists(key)) continue;
      const b = this.btn[k];
      const dy = (k === 'jump' || k === 'fire') ? -5 : 0;
      this.ctrlIcons[k] = this.add.image(b.x, b.y + dy, key).setScale(k === 'jump' ? 2 : (k === 'fire' ? 1.5 : 2)).setAlpha(0.6);
    }
    if (this.ctrlIcons.fire) this.ctrlIcons.fire.setVisible(!!this.g?.blaster);
    const lbl = (b, s) => this.add.text(b.x, b.y + b.r * 0.5, s, TXT(9, DARK_S, true)).setOrigin(0.5, 0.5).setAlpha(0.75);
    this.jumpLbl = lbl(this.btn.jump, 'ZIPLA');
    this.fireLbl = lbl(this.btn.fire, 'ATEŞ');
    this.fireLbl.setVisible(!!this.g?.blaster);
    this.drawControls();
  }

  drawControls() {
    const g = this.ctrlG, B = this.btn, P = this.pressed, I = this.ctrlIcons;
    g.clear();
    const circle = (b, on) => {
      g.fillStyle(0xffffff, on ? 0.45 : 0.2).fillCircle(b.x, b.y, b.r);
      g.lineStyle(2, DARK, on ? 0.6 : 0.3).strokeCircle(b.x, b.y, b.r);
    };
    const ico = (k, on) => {
      if (I[k]) { I[k].setAlpha(on ? 0.95 : 0.6); return false; }
      g.fillStyle(DARK, on ? 0.85 : 0.55);
      return true;
    };
    circle(B.left, P.left);
    if (ico('left', P.left)) g.fillTriangle(B.left.x - 9, B.left.y, B.left.x + 6, B.left.y - 10, B.left.x + 6, B.left.y + 10);
    circle(B.right, P.right);
    if (ico('right', P.right)) g.fillTriangle(B.right.x + 9, B.right.y, B.right.x - 6, B.right.y - 10, B.right.x - 6, B.right.y + 10);
    circle(B.jump, P.jump);
    if (ico('jump', P.jump)) g.fillTriangle(B.jump.x, B.jump.y - 17, B.jump.x - 11, B.jump.y - 3, B.jump.x + 11, B.jump.y - 3);
    if (this.g?.blaster) {
      circle(B.fire, P.fire);
      if (ico('fire', P.fire)) {
        g.fillRect(B.fire.x - 9, B.fire.y - 8, 12, 5);
        g.fillTriangle(B.fire.x + 3, B.fire.y - 10, B.fire.x + 3, B.fire.y - 1, B.fire.x + 10, B.fire.y - 5.5);
      }
    }
  }

  zoneOf(x, y) {
    if (this.paused || y < 36) return null;
    const W = this.W, B = this.btn;
    if (x < W * 0.4) return x < (B.left.x + B.right.x) / 2 ? 'left' : 'right';
    if (x > W * 0.55) {
      if (!this.g?.blaster) return 'jump';
      const dj = Phaser.Math.Distance.Between(x, y, B.jump.x, B.jump.y) / B.jump.r;
      const df = Phaser.Math.Distance.Between(x, y, B.fire.x, B.fire.y) / B.fire.r;
      return df < dj ? 'fire' : 'jump';
    }
    return null;
  }

  onPointerDown(p) {
    unlockAudio();
    const q = mantiksal(this, p.x, p.y);
    const z = this.zoneOf(q.x, q.y);
    this.zones.set(p.id, z);
    const now = this.game.loop.time;
    if (z === 'jump') ctl.jumpAt = now;
    else if (z === 'fire') ctl.fireAt = now;
  }

  onKey(e) {
    if (e.repeat) return;
    unlockAudio();
    const now = this.game.loop.time;
    switch (e.code) {
      case 'Space': case 'KeyW': case 'ArrowUp': case 'KeyZ':
        if (!this.paused) ctl.jumpAt = now;
        break;
      case 'KeyX': case 'KeyJ':
        if (!this.paused) ctl.fireAt = now;
        break;
      case 'KeyP': case 'Escape':
        if (this.paused) this.resumeGame(); else this.openPause();
        break;
      default: break;
    }
  }

  // Game.update başında çağrılır: tüm aktif dokunuşlar + klavye → ctl
  poll() {
    let l = false, r = false, j = false, f = false;
    const now = this.game.loop.time;
    for (const p of this.input.manager.pointers) {
      if (!p.isDown) { this.zones.delete(p.id); continue; }
      const q = mantiksal(this, p.x, p.y); // çoklu dokunuş: her parmak mantıksal koordinata
      const z = this.zoneOf(q.x, q.y);
      const prev = this.zones.get(p.id);
      if (z !== prev) {
        // Parmak kayarak zıpla/ateş bölgesine girdiyse yeni basış say
        if (z === 'jump') ctl.jumpAt = now;
        else if (z === 'fire') ctl.fireAt = now;
        this.zones.set(p.id, z);
      }
      if (z === 'left') l = true; else if (z === 'right') r = true; else if (z === 'jump') j = true; else if (z === 'fire') f = true;
    }
    const k = this.keys;
    if (k) {
      l = l || k.LEFT.isDown || k.A.isDown;
      r = r || k.RIGHT.isDown || k.D.isDown;
      j = j || k.SPACE.isDown || k.W.isDown || k.UP.isDown || k.Z.isDown;
      f = f || k.X.isDown || k.J.isDown;
    }
    if (this.paused) l = r = j = f = false;
    ctl.left = l; ctl.right = r; ctl.jump = j; ctl.fire = f;
    const P = this.pressed;
    if (P.left !== l || P.right !== r || P.jump !== j || P.fire !== f) {
      P.left = l; P.right = r; P.jump = j; P.fire = f;
      this.drawControls();
    }
  }

  // ---------- Giriş yazısı ----------
  showIntro() {
    const lv = this.g?.level;
    if (!lv) return;
    const W = this.W, H = this.H;
    const c = this.add.container(W / 2, H * 0.36);
    const title = this.add.text(0, -10, `Bölüm ${lv.id}${lv.name ? ` · ${lv.name}` : ''}`, TXT(18, DARK_S, true)).setOrigin(0.5);
    const hint = this.add.text(0, 12, lv.hint || '', { ...TXT(11), align: 'center', wordWrap: { width: W * 0.7 } }).setOrigin(0.5, 0);
    const w = Math.max(title.width, hint.width) + 24;
    const h = (lv.hint ? 34 + hint.height : 32);
    const bg = this.add.rectangle(0, -22, w, h, 0xffefe3, 0.92).setOrigin(0.5, 0).setStrokeStyle(2, DARK, 0.7);
    c.add([bg, title, hint]);
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: H * 0.34, duration: 180 });
    this.tweens.add({ targets: c, alpha: 0, delay: 1700, duration: 300, onComplete: () => c.destroy() });
  }

  // ---------- Duraklat ----------
  buildPause() {
    const W = this.W, H = this.H;
    const c = this.pauseC = this.add.container(0, 0).setDepth(100).setVisible(false);
    const dim = this.add.rectangle(0, 0, W, H, DARK, 0.45).setOrigin(0).setInteractive();
    const panel = this.add.rectangle(W / 2, H / 2, 210, 168, 0xfcdfcd, 1).setStrokeStyle(2, DARK, 1);
    const title = this.add.text(W / 2, H / 2 - 62, 'Duraklatıldı', TXT(18, DARK_S, true)).setOrigin(0.5);
    c.add([dim, panel, title]);
    const mk = (y, label, cb) => {
      const r = this.add.rectangle(W / 2, y, 160, 30, 0xffefe3, 1).setStrokeStyle(2, DARK, 0.8).setInteractive({ useHandCursor: true });
      const t = this.add.text(W / 2, y, label, TXT(13, DARK_S, true)).setOrigin(0.5);
      r.on('pointerdown', () => r.setFillStyle(0xb6d53c, 1));
      r.on('pointerout', () => r.setFillStyle(0xffefe3, 1));
      r.on('pointerup', () => { r.setFillStyle(0xffefe3, 1); sfx('button'); cb(); });
      c.add([r, t]);
    };
    mk(H / 2 - 24, 'Devam', () => this.resumeGame());
    mk(H / 2 + 12, 'Yeniden başla', () => this.restartLevel());
    mk(H / 2 + 48, 'Menü', () => this.toMenu());
  }

  openPause(already = false) {
    if (this.paused || !this.g || this.g.finished) return;
    this.paused = true;
    ctl.left = ctl.right = ctl.jump = ctl.fire = false;
    if (!already) this.scene.pause('Game');
    this.pauseC.setVisible(true);
  }

  resumeGame() {
    if (!this.paused) return;
    this.paused = false;
    this.pauseC.setVisible(false);
    this.zones.clear();
    resetCtl();
    this.scene.resume('Game');
  }

  restartLevel() {
    this.paused = false;
    this.g.scene.restart({ levelId: this.g.levelId });
  }

  toMenu() {
    this.paused = false;
    this.scene.stop('Game');
    if (this.scene.manager.keys.Menu) this.scene.start('Menu');
    else this.scene.start('Game', { levelId: 1 });
  }

  onHidden() { this.openPause(); }

  onResize() {
    if (RES.key === this.resKey || !this.sys.isActive()) return;
    this.scene.restart({ ...this.initData, noIntro: true });
  }

  // ---------- Üst şerit güncelleme ----------
  update() {
    const g = this.g;
    if (!g || !g.level) return;
    const L = this.last;
    if (L.lives !== g.lives) {
      L.lives = g.lives;
      this.hearts.forEach((h, i) => h.setAlpha(i < g.lives ? 1 : 0.22));
    }
    if (L.coins !== g.coins) {
      L.coins = g.coins;
      this.coinText.setText(String(g.coins));
    }
    if (L.gems !== g.gems.size) {
      L.gems = g.gems.size;
      this.gemSlots.forEach((s, i) => s.setAlpha(g.gems.has(i) ? 1 : 0.25));
    }
    let tStr, tCol = DARK_S;
    if (g.mode === 'timed' && g.timeLimit > 0) {
      const rem = g.timeLimit * 1000 - g.timeMs;
      tStr = fmt(rem);
      if (rem < 10000) tCol = RED_S;
    } else tStr = fmt(g.timeMs);
    if (L.t !== tStr || L.tc !== tCol) { L.t = tStr; L.tc = tCol; this.timeText.setText(tStr).setColor(tCol); }

    // Hayalet farkı: + = hayaletin gerisinde (kırmızı), - = önünde (yeşil)
    if (g.rakip) {
      const m = `${g.rakip.ad}  ${farkMetni(g.fark || 0)}`;
      if (L.fk !== m) { L.fk = m; this.farkText.setText(m).setColor((g.fark || 0) > 0 ? RED_S : '#4E8A12').setVisible(true); }
    }

    // Kovalayan canavar mesafesi
    if (g.chaser) {
      const d = Math.max(0, g.chaserDist);
      const frac = Phaser.Math.Clamp(d / 24, 0, 1);
      const bw = 110, x0 = this.W / 2 - bw / 2;
      const cb = this.chaseBar.setVisible(true);
      cb.clear();
      cb.fillStyle(DARK, 0.75).fillRect(x0 - 1, 39, bw + 2, 6);
      cb.fillStyle(d < 6 ? 0xdc3439 : 0xb6d53c, 1).fillRect(x0, 40, Math.max(1, Math.round(bw * frac)), 4);
      const s = `Canavar: ${Math.round(d)} m`;
      if (L.cs !== s) { L.cs = s; this.chaseText.setText(s).setColor(d < 6 ? RED_S : DARK_S).setVisible(true); }
    }

    // Kapı geri sayımı
    const di = g.doorInfo;
    if (di) {
      const frac = Phaser.Math.Clamp(di.remaining / di.total, 0, 1);
      const bw = 90, x0 = this.W / 2 - bw / 2, y0 = g.chaser ? 58 : 36;
      const db = this.doorBar.setVisible(true);
      db.clear();
      db.fillStyle(DARK, 0.75).fillRect(x0 - 1, y0 - 1, bw + 2, 6);
      db.fillStyle(frac < 0.3 ? 0xdc3439 : 0xffbd20, 1).fillRect(x0, y0, Math.max(1, Math.round(bw * frac)), 4);
      this.doorText.setPosition(this.W / 2, y0 + 12).setText(`Kapı açık: ${(di.remaining / 1000).toFixed(1)} sn`).setVisible(true);
    } else if (this.doorBar.visible) {
      this.doorBar.setVisible(false);
      this.doorText.setVisible(false);
    }

    // Tabela ipucu
    const st = g.signText;
    if (L.st !== st) {
      L.st = st;
      if (st) this.signText.setText(st).setVisible(true).setAlpha(0).setScale(0.9);
      if (st) this.tweens.add({ targets: this.signText, alpha: 1, scale: 1, duration: 140 });
      else this.signText.setVisible(false);
    }
  }
}
