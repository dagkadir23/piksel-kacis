import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, sayi, notr, kaydir, engel } from './ortak.js';
import { getSave } from '../meta/save.js';
import { siralama } from '../platform/sunucu.js';
import { istatistikler } from '../meta/profil.js';

// [anahtar, ad, tur, kapsam]
const SEKMELER = [['ilerleme', 'En İleri', 'ilerleme', ''], ['yildiz', 'Yıldız', 'yildiz', ''], ['arkadas', 'Arkadaşlar', 'ilerleme', 'arkadas']];
const MADALYA = [C.gold, 0xC9CED6, 0xD08A55];

export class Leaderboard extends Phaser.Scene {
  constructor() { super('Leaderboard'); }
  init(d) { this.tur = d?.tur || 'ilerleme'; } // tur = sekme anahtarı
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Sıralama', { anahtar: true });
    engel(this, 0, 34, W, 30, 15);
    this.sekmeD = SEKMELER.map(([k, ad], i) => dugme(this, W / 2 + (i - 1) * 104, 50, 100, 24, ad, () => this.git(k), { size: 12 }).setDepth(16));
    this.alan = kaydir(this, 0, 90, W, 138);
    this.kutu = this.alan.c;
    this.alt = this.add.container(0, 0);
    this.yuk = 0;
    this.git(this.tur);
  }
  async git(tur) {
    this.tur = tur;
    const sira = ++this.yuk;
    this.yuk = sira;
    this.sekmeD.forEach((d, i) => { const a = SEKMELER[i][0] === tur; d.setColors(a ? C.green : C.panel, a ? C.greenD : C.edge); });
    this.kutu.removeAll(true); this.alt.removeAll(true);
    if (this.uyari) { this.uyari.destroy(); this.uyari = null; }
    const yt = yazi(this, this.W / 2, 140, 'Yükleniyor…', 14, C.soft); this.kutu.add(yt); yt.y = 50;
    this.alan.ayarla(0);
    let r = null;
    const [, , t, kapsam] = SEKMELER.find((q) => q[0] === tur);
    try { r = await siralama(t, 50, kapsam); } catch { r = null; }
    if (!this.scene.isActive() || this.yuk !== sira || this.tur !== tur) return;
    this.kutu.removeAll(true);
    if (!r) { this.bos(tur === 'arkadas' ? 'Arkadaş sıralamasına şu an ulaşılamıyor. İnternetini kontrol edip tekrar dene.' : 'Sıralamaya şu an ulaşılamıyor. İnternetini kontrol edip tekrar dene.'); return; }
    if (r.onbellek) this.uyariGoster(`Çevrimdışısın: ${Math.max(1, Math.round((Date.now() - r.zaman) / 60000))} dk önceki sıralama gösteriliyor.`);
    this.ciz(r);
  }
  uyariGoster(m) {
    const g = this.add.graphics(); g.fillStyle(0xFFE9A8).fillRect(0, 64, this.W, 22);
    const t = yazi(this, this.W / 2, 75, m, 12, C.text, { bold: true });
    this.uyari = this.add.container(0, 0, [g, t]);
  }
  bos(m) {
    const W = this.W;
    this.kutu.add(yazi(this, W / 2, 40, m, 13, C.soft, { wrap: W - 60 }));
    this.alt.add(dugme(this, W / 2, 252, 160, 28, 'Tekrar dene', () => this.git(this.tur), { size: 13 }));
    this.alan.ayarla(0);
  }
  ciz(r) {
    const W = this.W, c = this.kutu, ben = getSave().profil.oyuncuId;
    if (!r.liste.length) {
      if (this.tur === 'arkadas') { // arkadaşsızsa: ekleme yolu göster
        this.kutu.add(yazi(this, W / 2, 40, 'Arkadaşların henüz sıralamada değil.\nArkadaş ekleyip kimin önde olduğunu gör!', 13, C.soft, { wrap: W - 60 }));
        this.alt.add(dugme(this, W / 2, 252, 160, 28, 'Arkadaş ekle', () => this.scene.start('Arkadaslar'), { size: 13 }));
        this.alan.ayarla(0);
      } else this.bos('Henüz kimse sıralamada değil. İlk sen ol!');
      return;
    }
    const satir = (x, y, w, o, vurgu) => {
      const g = this.add.graphics();
      g.fillStyle(vurgu ? C.green : C.edge).fillRoundedRect(x, y + 2, w, 22, 5); g.fillStyle(vurgu ? 0xEAF6C8 : C.panel).fillRoundedRect(x, y, w, 22, 5);
      const k = [];
      k.push(g);
      const sr = yazi(this, x + 26, y + 11, o.sira ? `${o.sira}` : '-', 14, o.sira <= 3 ? C.text : C.soft, { bold: true });
      if (o.sira && o.sira <= 3) { const m = this.add.graphics(); m.fillStyle(MADALYA[o.sira - 1]).fillCircle(x + 26, y + 11, 11); k.push(m); }
      k.push(sr);
      const tx = 'player-' + (o.karakter || 'blue');
      if (this.textures.exists(tx) && this.textures.get(tx).frameTotal >= 6) k.push(this.add.image(x + 56, y + 11, tx, 3).setScale(1.2));
      k.push(yazi(this, x + 72, y + 11, o.ad || '-', 13, C.text, { ox: 0, bold: true }));
      const v = this.tur === 'yildiz' ? `${sayi(o.yildiz || 0)}` : `Bölüm ${o.enIleriBolum || 0}`;
      const alt = this.tur === 'yildiz' ? `Bölüm ${o.enIleriBolum || 0}` : `${sayi(o.yildiz || 0)} elmas`;
      k.push(yazi(this, x + w - 10, y + 11, v, 13, C.text, { ox: 1, bold: true }));
      k.push(yazi(this, x + w - 96, y + 11, alt, 12, C.soft, { ox: 1 }));
      return k;
    };
    r.liste.forEach((o, i) => c.add(satir(8, 2 + i * 26, W - 16, o, ben && o.oyuncuId === ben)));
    this.alan.ayarla(r.liste.length * 26 + 4); this.alan.git(0);
    // sabit alt satır: kendi sıram
    const st = istatistikler();
    const b = r.ben || { sira: getSave().sunucu.son?.sira ?? null, enIleriBolum: st.enIleri, yildiz: st.yildiz, ad: getSave().profil.ad || 'Sen', karakter: getSave().skin };
    this.alt.add(this.add.graphics().fillStyle(C.edge).fillRect(0, 230, W, 2));
    const ogeler = satir(8, 232, W - 16, { ...b, ad: b.ad || getSave().profil.ad || 'Sen' }, true);
    this.alt.add(ogeler);
    if (!b.sira) this.alt.add(yazi(this, W / 2 + 20, 255, 'Sıralamaya girmek için bir bölüm bitir.', 12, C.soft));
  }
}
