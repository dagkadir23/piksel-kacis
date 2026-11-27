import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, notr, sure, kaydir, avatar } from './ortak.js';
import { getSave, getSkin } from '../meta/save.js';
import { yerelHayalet } from '../meta/hayalet.js';
import { hayaletArkadaslar, hayaletGetir, sunucuHataMetni } from '../platform/sunucu.js';
import { toast } from '../meta/ortak.js';

// Bir hayaletle yarışı başlatır. kim: { oyuncuId } (arkadaş) ya da { ben:true }. Hata olursa toast; çözülür: başlatıldı mı.
export async function rakipleBaslat(sahne, bolum, kim, bilinenSure) {
  try {
    if (kim.ben) {
      const h = yerelHayalet(bolum);
      if (!h) { toast('Bu bölümde henüz rekor hayaletin yok', 'icon-star'); return false; }
      sahne.scene.start('Game', { levelId: bolum, rakip: { kimlik: 'ben', ad: 'Rekorun', karakter: getSkin(), sureMs: h.ms, veri: h.v } });
      return true;
    }
    const r = await hayaletGetir(kim.oyuncuId, bolum, bilinenSure);
    if (!sahne.scene.isActive()) return false;
    sahne.scene.start('Game', { levelId: bolum, rakip: { kimlik: r.oyuncuId, ad: r.ad, karakter: r.karakter, sureMs: r.sureMs, veri: r.veri } });
    return true;
  } catch (e) {
    toast(e.kod === 'bulunamadi' ? 'Bu hayalet artık yok' : sunucuHataMetni(e.kod), 'icon-star');
    return false;
  }
}

// Bölüm seçiminde: normal oyna ya da hayaletle yarış (kendi rekorun + hayaleti olan arkadaşlar).
// init: { levelId }
export class Yaris extends Phaser.Scene {
  constructor() { super('Yaris'); }
  init(d) { this.bolum = d.levelId; }
  create() {
    const W = temel(this);
    this.scene.bringToTop();
    this.mesgul = false;
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 340, ph = 236, px = W / 2 - pw / 2, py = (H - ph) / 2;
    panel(this, px, py, pw, ph, { r: 8 });
    yazi(this, W / 2, py + 20, `Bölüm ${this.bolum}`, 16, C.text, { bold: true });
    yazi(this, W / 2, py + 38, 'Bir hayaletle yarış ya da normal oyna', 12, C.soft);
    this.k = kaydir(this, px + 10, py + 52, pw - 20, 112);
    this.c = this.k.c;
    this.satir = 0;
    this.durum = yazi(this, pw / 2 - 10, 0, '', 12, C.soft, { wrap: pw - 40 });
    this.c.add(this.durum);
    const yh = yerelHayalet(this.bolum);
    if (yh) this.satirEkle({ ben: true, ad: 'Kendi rekorun', karakter: getSkin(), sureMs: yh.ms });
    this.durumYaz(getSave().profil.token ? 'Arkadaşlar yükleniyor…' : '');
    this.arkadaslariYukle();
    dugme(this, W / 2 - 80, py + ph - 24, 140, 30, 'Normal oyna', () => this.git(), { size: 13 });
    dugme(this, W / 2 + 80, py + ph - 24, 120, 30, 'Vazgeç', () => this.scene.stop(), { ...notr, size: 13 });
  }
  durumYaz(m) {
    this.durum.setText(m).setY(this.satir * 28 + 14);
    this.k.ayarla(Math.max(112, this.satir * 28 + (m ? 28 : 0)));
  }
  satirEkle(o) {
    const w = 320, y = this.satir * 28;
    const g = this.add.graphics();
    g.fillStyle(C.edge).fillRoundedRect(0, y + 2, w, 24, 5); g.fillStyle(C.white).fillRoundedRect(0, y, w, 24, 5);
    this.c.add(g);
    this.c.add(avatar(this, o.karakter, 16, y + 20, 1.2));
    this.c.add(yazi(this, 32, y + 12, o.ad, 12, C.text, { ox: 0, bold: true }));
    this.c.add(yazi(this, w - 92, y + 12, sure(o.sureMs), 12, C.soft, { ox: 1 }));
    this.c.add(dugme(this, w - 38, y + 12, 66, 20, 'Yarış', () => this.baslat(o), { size: 12, fill: C.blue, edge: C.blueD, text: C.white }));
    this.satir++;
  }
  async arkadaslariYukle() {
    if (!getSave().profil.token) { this.durumYaz(''); return; }
    try {
      const l = await hayaletArkadaslar(this.bolum);
      if (!this.scene.isActive()) return;
      l.forEach((o) => this.satirEkle(o));
      this.durumYaz(!this.satir ? 'Bu bölümde hayaleti olan arkadaşın yok.' : '');
    } catch (e) {
      if (this.scene.isActive()) this.durumYaz(this.satir ? 'Arkadaş hayaletleri yüklenemedi.' : 'Arkadaş hayaletleri yüklenemedi (çevrimdışı olabilirsin).');
    }
  }
  async baslat(o) {
    if (this.mesgul) return;
    this.mesgul = true;
    // Başlatma, altta çalışan bölüm seçimi sahnesi üzerinden yapılır (o sahne durur, bu pencere ayrıca kapanır)
    if (!(await rakipleBaslat(this.scene.get('LevelSelect'), this.bolum, o.ben ? { ben: true } : { oyuncuId: o.oyuncuId }, o.sureMs))) this.mesgul = false;
    else this.scene.stop();
  }
  git() { if (this.mesgul) return; this.mesgul = true; this.scene.get('LevelSelect').scene.start('Game', { levelId: this.bolum }); this.scene.stop(); }
}
