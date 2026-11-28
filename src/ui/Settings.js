import Phaser from 'phaser';
import { SURUM, SADE } from '../config.js';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, sayi, kirmizi, notr, engel } from './ortak.js';
import { getSave, getSetting, setSetting, resetSave } from '../meta/save.js';
import { toast } from '../meta/ortak.js';
import { geriYukleAkis } from '../meta/satin.js';

export class Settings extends Phaser.Scene {
  constructor() { super('Settings'); }
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Ayarlar', { sayacYok: false });
    const lw = Math.min(300, W / 2 + 10), lx = 14;
    [['sound', 'Ses efektleri', 'icon-sound'], ['music', 'Müzik', 'icon-sound'], ['haptics', 'Titreşim', 'icon-gift']].forEach(([k, ad, ik], i) => {
      const y = 62 + i * 46;
      panel(this, lx, y, lw, 38, { r: 6 });
      ikon(this, ik, lx + 20, y + 19, 20);
      yazi(this, lx + 40, y + 19, ad, 14, C.text, { ox: 0, bold: true });
      const b = dugme(this, lx + lw - 42, y + 18, 66, 28, '', () => { setSetting(k, !getSetting(k)); boya(); }, { size: 12 });
      const boya = () => { const a = getSetting(k); b.setLabel(a ? 'AÇIK' : 'KAPALI'); b.setColors(a ? C.green : C.grey, a ? C.greenD : C.greyD); };
      boya();
    });
    // istatistikler
    const sx = lx + lw + 14, sw = W - sx - 14, st = getSave().stats;
    panel(this, sx, 62, sw, 130, { r: 6 });
    yazi(this, sx + sw / 2, 76, 'İstatistikler', 12, C.text, { bold: true });
    [['Bitirilen bölüm', st.levelsDone], ['Toplanan altın', st.coin], ['Öldürülen canavar', st.kill], ['Zıplama', st.jump], ['Tamamlanan görev', st.questsDone]].forEach(([a, v], i) => {
      yazi(this, sx + 8, 98 + i * 18, a, 10, C.soft, { ox: 0 });
      yazi(this, sx + sw - 8, 98 + i * 18, sayi(v), 11, C.text, { ox: 1, bold: true });
    });
    if (!SADE) dugme(this, W / 2 - 100, 226, 192, 32, 'Satın alımları geri yükle', async () => {
      if (this.mesgul) return; this.mesgul = true;
      const r = await geriYukleAkis(); this.mesgul = false;
      toast(!r.ok ? r.hata : r.n ? `${r.n} ürün geri yüklendi` : 'Geri yüklenecek yeni ürün bulunamadı', 'icon-shop');
    }, { ...notr, size: 12 });
    dugme(this, SADE ? W / 2 : W / 2 + 100, 226, 192, 32, 'Kaydı Sıfırla', () => this.onay(), { ...kirmizi, size: 13 });
    yazi(this, W / 2, 257, `Zıpzıp Macera v${SURUM}  ·  Kenney karoları (CC0)`, 9, C.soft);
  }
  onay() {
    const W = this.W;
    const k = this.add.container(0, 0).setDepth(50);
    const z = this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pn = this.add.graphics();
    pn.fillStyle(C.edge).fillRoundedRect(W / 2 - 160, 63, 320, 150, 8); pn.fillStyle(C.panel).fillRoundedRect(W / 2 - 160, 60, 320, 150, 8);
    k.add([z, pn,
      yazi(this, W / 2, 86, 'Emin misin?', 18, C.red, { bold: true }),
      yazi(this, W / 2, 124, 'Tüm altın, elmas, skin ve bölüm\nilerlemen silinecek. Geri alınamaz.', 12, C.text),
      dugme(this, W / 2 - 70, 176, 120, 36, 'Vazgeç', () => k.destroy(), { ...notr, size: 13 }),
      dugme(this, W / 2 + 70, 176, 120, 36, 'Evet, sil', () => { resetSave(); toast('Kayıt sıfırlandı', 'icon-gear'); this.scene.start('Menu'); }, { ...kirmizi, size: 13 }),
    ]);
  }
}
