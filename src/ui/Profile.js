import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, canliKarakter, sayi, notr } from './ortak.js';
import { getSave, getSkin } from '../meta/save.js';
import { adAl, istatistikler, sureMetni } from '../meta/profil.js';
import { SKINLER, skinBul } from '../meta/magaza.js';
import { siralama } from '../platform/sunucu.js';
import { paylas } from '../platform/yerel.js';
import { toast } from '../meta/ortak.js';

export class Profile extends Phaser.Scene {
  constructor() { super('Profile'); }
  create() {
    const W = temel(this);
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    baslik(this, W, 'Profil', { anahtar: true });
    const sv = getSave(), st = istatistikler();
    // sol: avatar + ad
    const lx = 10, lw = 168, top = 42;
    panel(this, lx, top, lw, 218, { r: 7 });
    const kutu = this.add.graphics(); kutu.fillStyle(C.bg).fillRoundedRect(lx + 14, top + 12, lw - 28, 92, 6);
    canliKarakter(this, getSkin(), lx + lw / 2, top + 64, 5);
    yazi(this, lx + lw / 2, top + 118, skinBul(getSkin())?.ad || '', 12, C.soft);
    this.adT = yazi(this, lx + lw / 2, top + 138, adAl() || 'Adsız', 16, C.text, { bold: true, wrap: lw - 14 });
    dugme(this, lx + lw / 2, top + 166, 140, 26, 'Adı değiştir', () => this.adDegistir(), { size: 12 });
    const kod = sv.profil.arkadasKodu;
    if (kod) {
      yazi(this, lx + lw / 2, top + 194, `Arkadaş kodu: ${kod}`, 12, C.soft);
      dugme(this, lx + lw / 2, top + 212, 110, 20, 'Paylaş', async () => { try { const r = await paylas(`Zıpzıp Macera'da arkadaşım ol! Kodum: ${kod}`); if (r === 'kopyalandi') toast('Kod panoya kopyalandı', 'icon-star'); } catch { toast('Paylaşılamadı', 'icon-star'); } }, { ...notr, size: 12 });
    } else yazi(this, lx + lw / 2, top + 200, 'Bir bölüm bitirince\nsıralamaya girersin.', 12, C.soft);
    // sağ: istatistikler
    const rx = lx + lw + 10, rw = W - rx - 10;
    panel(this, rx, top, rw, 172, { r: 7 });
    const satirlar = [
      ['En ileri bölüm', st.enIleri ? `${st.enIleri}` : '-'], ['Toplam yıldız (elmas)', sayi(st.yildiz)], ['Toplanan altın', sayi(st.altin)],
      ['Ölüm', sayi(st.olum)], ['Oynama süresi', sureMetni(st.sureMs)], ['Başarım', `${st.basarim}`], ['Dünya sırası', '…'],
    ];
    this.sira = null;
    satirlar.forEach(([a, v], i) => {
      const y = top + 16 + i * 22;
      yazi(this, rx + 12, y, a, 12, C.soft, { ox: 0 });
      const t = yazi(this, rx + rw - 12, y, v, 14, C.text, { ox: 1, bold: true });
      if (i === 6) this.siraT = t;
    });
    const bw = (rw - 8 * 4) / 3;
    dugme(this, rx + 8 + bw / 2, top + 196, bw, 30, 'Sıralama', () => this.scene.start('Leaderboard'), { size: 12 });
    dugme(this, rx + 16 + bw * 1.5, top + 196, bw, 30, 'Arkadaşlar', () => this.scene.start('Arkadaslar'), { size: 12, fill: C.blue, edge: C.blueD, text: C.white });
    dugme(this, rx + 24 + bw * 2.5, top + 196, bw, 30, 'Karakterler', () => this.scene.start('Shop'), { ...notr, size: 12 });
    this.siraYukle();
  }
  async siraYukle() {
    const son = getSave().sunucu.son;
    try {
      const r = await siralama('ilerleme', 50);
      if (!this.siraT?.active) return;
      const s = r.ben?.sira ?? null;
      this.siraT.setText(s ? `${s}.` : 'Henüz yok');
    } catch {
      if (this.siraT?.active) this.siraT.setText(son?.sira ? `${son.sira}. (çevrimdışı)` : 'Çevrimdışı');
    }
  }
  adDegistir() {
    this.scene.launch('AdPenceresi', { ilk: false, onBitti: (ad) => { if (ad && this.adT?.active) { this.adT.setText(ad); toast('Takma adın güncellendi', 'icon-star'); } } });
  }
}
