import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, sayaclar, kayitDinle, oyuncuGorsel, ikon, BOLUM_SAYISI } from './ortak.js';
import { getSave, getSkin, enYuksekAcik } from '../meta/save.js';
import { alinabilir } from '../meta/gorevler.js';
import { takvimDurum, carkHazir } from '../meta/gunluk.js';
import { alinabilirSayisi } from '../meta/basarim.js';
import { baslangicPenceresiGerek } from '../meta/satin.js';
import { SADE } from '../config.js';
import { magazaVar } from '../platform/yerel.js';
import { gunAnahtari, dunAnahtari } from '../meta/ortak.js';
import { arkadasOzet, bekleyenleriGonder, olaylariGordu } from '../platform/sunucu.js';
import { rakipleBaslat } from './Yaris.js';

const GY = 238; // zemin üst çizgisi

export class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const W = temel(this);
    this.W = W;
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    this.sahne(W);
    this.arayuz(W);
    if (!SADE) this.arkadasBildirim(W);
    if (magazaVar() && getSave().stats.levelsDone >= 1 && baslangicPenceresiGerek(gunAnahtari(), dunAnahtari())) this.time.delayedCall(600, () => this.scene.launch('Teklif'));
  }

  // ---- hareketli arka plan ----
  sahne(W) {
    const v = this.textures.exists('tiles');
    this.v = v;
    this.dekor = []; this.t = 0;
    // bulutlar (yavaş)
    for (let i = 0; i < 4; i++) {
      const x = (W / 4) * i + Math.random() * 60, y = 24 + Math.random() * 90;
      const o = v ? this.add.image(x, y, 'tiles', [12, 2, 1, 12][i]).setScale(3).setAlpha(0.9) : this.bulut(x, y);
      this.dekor.push({ o, hiz: 6 + Math.random() * 5, bulut: true });
    }
    // zemin
    if (v) {
      this.zemin = this.add.tileSprite(0, GY, W, 32, 'tiles', 4).setOrigin(0, 0).setTileScale(2, 2);
    } else {
      this.zemin = this.add.graphics();
      this.zemin.fillStyle(C.green).fillRect(0, GY, W, 6).fillStyle(0xD9A98F).fillRect(0, GY + 6, W, 5);
    }
    // süs: ağaç, mantar, lale, çit, filiz
    let x = 150;
    while (x < W + 300) {
      const tip = Math.floor(Math.random() * 6);
      this.dekor.push({ o: this.suse(tip, x), hiz: 60 });
      x += 80 + Math.random() * 110;
    }
    // altınlar ve arılar
    for (let i = 0; i < 3; i++) {
      const o = v ? this.add.image(W * 0.45 + i * 70, GY - 24, 'tiles', 44).setScale(2) : ikon(this, 'icon-coin', W * 0.45 + i * 70, GY - 24, 20);
      this.dekor.push({ o, hiz: 60, bob: i * 0.7, y0: GY - 24 });
    }
    for (let i = 0; i < 2; i++) {
      const o = v ? this.add.image(W + i * 220, 100 + i * 20, 'tiles', 51).setScale(2) : this.add.rectangle(W + i * 220, 100, 14, 12, C.gold);
      this.dekor.push({ o, hiz: 28, bob: i * 1.7, y0: 100 + i * 20, ari: v });
    }
    // tırtıl
    this.tirtil = v ? this.add.image(W + 40, GY, 'tiles', 55).setScale(2).setOrigin(0.5, 1) : this.add.rectangle(W + 40, GY - 8, 20, 14, C.red).setOrigin(0.5, 1);
    this.tirtilHiz = 60;
    // oyuncu
    this.oy = oyuncuGorsel(this, getSkin(), 64, GY - 16, 2);
    if (this.oy.setOrigin) this.oy.setOrigin(0.5, 1);
    this.oy.y = GY;
    this.zipliyor = false;
  }
  bulut(x, y) {
    const g = this.add.graphics({ x, y });
    g.fillStyle(0xFFF6EE).fillRoundedRect(-24, -6, 48, 12, 6).fillRoundedRect(-14, -12, 24, 12, 6);
    return g;
  }
  suse(tip, x) {
    const v = this.v;
    if (!v) {
      const g = this.add.graphics({ x, y: GY });
      if (tip === 0 || tip === 1) { g.fillStyle(0xD9A98F).fillRect(-3, -50, 6, 50).fillStyle(C.green).fillRoundedRect(-18, -80, 36, 34, 6); }
      else if (tip === 2) { g.fillStyle(C.red).fillRoundedRect(-7, -16, 14, 8, 4).fillStyle(0xFFF6EE).fillRect(-2, -8, 4, 8); }
      else { g.fillStyle(C.red).fillRect(-3, -14, 6, 10).fillStyle(C.greenD).fillRect(-1, -6, 2, 6); }
      return g;
    }
    if (tip <= 1) {
      const c = this.add.container(x, GY);
      c.add([this.add.image(0, 0, 'tiles', 48).setOrigin(0.5, 1).setScale(2), this.add.image(0, -32, 'tiles', 48).setOrigin(0.5, 1).setScale(2), this.add.image(0, -64, 'tiles', 38).setOrigin(0.5, 1).setScale(2)]);
      return c;
    }
    const f = [30, 31, 32, 33, 34, 36][tip];
    return this.add.image(x, GY, 'tiles', f).setOrigin(0.5, 1).setScale(2);
  }

  update(time, dt) {
    const W = this.W, s = dt / 1000;
    this.t += s;
    if (this.v) this.zemin.tilePositionX += 60 * s / 2; // tile ölçeği 2: dünya px / 2
    for (const d of this.dekor) {
      d.o.x -= d.hiz * s;
      if (d.o.x < -60) d.o.x = W + 40 + Math.random() * 120;
      if (d.bob !== undefined) d.o.y = d.y0 + Math.sin(this.t * 3 + d.bob) * 4;
      if (d.ari && this.v) d.o.setFrame(Math.floor(this.t * 8) % 2 ? 51 : 52);
    }
    // tırtıl + zıplama
    this.tirtil.x -= this.tirtilHiz * s;
    if (this.tirtil.x < -30) this.tirtil.x = W + 60 + Math.random() * 200;
    if (this.v) this.tirtil.setFrame(Math.floor(this.t * 5) % 2 ? 55 : 56);
    if (!this.zipliyor && this.tirtil.x - this.oy.x < 55 && this.tirtil.x > this.oy.x) {
      this.zipliyor = true;
      this.tweens.add({ targets: this.oy, y: GY - 46, duration: 260, yoyo: true, ease: 'Sine.easeOut', onComplete: () => { this.oy.y = GY; this.zipliyor = false; } });
    }
    // koşu animasyonu
    const k = Math.floor(this.t * 9) % 2;
    if (this.oy.setFrame) {
      const sk = getSkin();
      if (this.textures.exists('player-' + sk) && this.textures.get('player-' + sk).frameTotal >= 6) this.oy.setFrame(this.zipliyor ? 3 : 3 + k);
      else if (this.v) this.oy.setFrame(this.zipliyor ? 46 : 45 + k);
    } else if (!this.zipliyor) this.oy.scaleY = 2 + k * 0.1;
  }

  // ---- arayüz ----
  arayuz(W) {
    // başlık
    const ty = 40;
    yazi(this, W / 2 + 2, ty + 3, 'ZIPZIP MACERA', 32, C.edge, { bold: true });
    const baslik = yazi(this, W / 2, ty, 'ZIPZIP MACERA', 32, C.text, { bold: true });
    this.tweens.add({ targets: baslik, y: ty - 2, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    sayaclar(this, W - 6, 6, { anahtar: true });

    // OYNA
    const sira = Math.min(enYuksekAcik(), BOLUM_SAYISI);
    const oyna = dugme(this, W / 2, 98, 240, 50, 'OYNA', () => this.scene.start('Game', { levelId: sira }), { size: 24 });
    const rozet = yazi(this, 96, 1, `Bölüm ${sira}`, 11, C.text, { bold: true });
    oyna.add(rozet);
    this.tweens.add({ targets: oyna, scale: 1.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // ızgara
    const pad = 8, gap = 4, bw = (W - pad * 2 - gap * 4) / 5, bh = 34;
    const liste = [
      ['Bölümler', 'icon-map', 'LevelSelect', null],
      ['Görevler', 'icon-quest', 'Quests', () => alinabilir() > 0],
      ['Mağaza', 'icon-shop', 'Shop', null],
      ['Başarımlar', 'icon-trophy', 'Achievements', () => alinabilirSayisi() > 0],
      ['Günlük', 'icon-gift', 'Daily', () => takvimDurum().alinabilir],
      ['Çark', 'icon-wheel', 'Daily', () => carkHazir(), { sekme: 'cark' }],
      ['Sandık', 'icon-chest', 'Chest', () => getSave().keys > 0],
      ['Profil', 'icon-user', 'Profile', null],
      ['Sıralama', 'icon-board', 'Leaderboard', null],
      ['Arkadaşlar', 'icon-user', 'Arkadaslar', () => !!this.ozet && (this.ozet.gelen > 0 || !!this.ozet.olay)],
    ];
    if (SADE) liste.splice(7, 3); // Profil, Sıralama, Arkadaşlar (sunucu gerektirir)
    this.dugmeler = [];
    liste.forEach(([ad, ik, sahne, nk, veri], i) => {
      const cx = pad + bw / 2 + (i % 5) * (bw + gap), cy = 152 + Math.floor(i / 5) * 40;
      const d = dugme(this, cx, cy, bw, bh, ad, () => this.scene.start(sahne, veri), { icon: ik, iconSize: 16, size: 12, fill: C.panel, edge: C.edge });
      this.dugmeler.push([d, nk]);
    });
    this.yenile = () => { for (const [d, nk] of this.dugmeler) d.nokta(nk ? nk() : false); };
    this.yenile();
    kayitDinle(this, this.yenile);
    // ayarlar: sol üstte küçük simge düğmesi
    dugme(this, 30, 18, 44, 26, '', () => this.scene.start('Settings'), { icon: 'icon-gear', iconSize: 16, fill: C.panel, edge: C.edge });
  }

  // Arkadaş bildirimleri: gelen istek / rekor-kirildi olayı → düğmede nokta + "Rövanş" şeridi. Çevrimdışıyken sessizce atlanır.
  async arkadasBildirim(W) {
    bekleyenleriGonder(); // bekleyen bölüm raporu / hayalet varsa gönder (sessiz)
    const o = await arkadasOzet();
    if (!this.scene.isActive() || !o) return;
    this.ozet = o; this.yenile?.();
    if (!o.olay) return;
    const ev = o.olay, ad = ev.ad.length > 12 ? ev.ad.slice(0, 11) + '.' : ev.ad;
    const pw = 392, px = W / 2 - pw / 2, py = 214;
    panel(this, px, py, pw, 24, { r: 6, golge: 2 });
    yazi(this, px + 10, py + 12, `${ad}: ${ev.bolum}. bölümde rekorunu kırdı`, 12, C.text, { ox: 0, bold: true });
    dugme(this, px + pw - 40, py + 12, 70, 20, 'Rövanş', async () => {
      if (this.rovansMesgul) return; this.rovansMesgul = true;
      if (await rakipleBaslat(this, ev.bolum, { oyuncuId: ev.oyuncuId })) olaylariGordu(ev.zaman); else this.rovansMesgul = false;
    }, { size: 12, fill: C.red, edge: C.redD, text: C.white });
  }
}
