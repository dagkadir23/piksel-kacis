import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, notr } from './ortak.js';
import { arkadasEkle, sunucuHataMetni } from '../platform/sunucu.js';

const SONUC = { gonderildi: 'Arkadaşlık isteği gönderildi.', 'zaten-arkadas': 'Zaten arkadaşsınız.', 'karsilikli-kabul': 'Artık arkadaşsınız!' };

// Arkadaş ekleme penceresi (kod ya da tam takma ad). Giriş deseni AdPenceresi ile aynı: gizli HTML <input>.
// init: { onBitti(durum|null) }
export class ArkadasEkle extends Phaser.Scene {
  constructor() { super('ArkadasEkle'); }
  init(d) { this.d = d || {}; }
  create() {
    const W = temel(this);
    this.scene.bringToTop();
    this.mesgul = false; this.kapandi = false;
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 340, ph = 150, px = W / 2 - pw / 2, py = 8; // klavye altı kapatsın diye üstte
    panel(this, px, py, pw, ph, { r: 8 });
    yazi(this, W / 2, py + 20, 'Arkadaş ekle', 16, C.text, { bold: true });
    yazi(this, W / 2, py + 40, 'Arkadaş kodunu (6 karakter) ya da takma adını yaz', 12, C.soft);
    const kx = px + 20, kw = pw - 40, ky = py + 54;
    const kutu = this.add.graphics();
    kutu.fillStyle(C.edge).fillRoundedRect(kx, ky + 2, kw, 30, 5); kutu.fillStyle(C.white).fillRoundedRect(kx, ky, kw, 30, 5);
    const metin = yazi(this, kx + 8, ky + 15, '', 16, C.text, { ox: 0, bold: true });
    this.hata = yazi(this, W / 2, py + 96, '', 12, C.red, { wrap: pw - 30 });
    this.add.zone(kx + kw / 2, ky + 15, kw, 30).setInteractive().on('pointerup', () => this.input_?.focus());
    const el = this.input_ = document.createElement('input');
    el.type = 'text'; el.maxLength = 16; el.autocomplete = 'off'; el.autocapitalize = 'characters'; el.spellcheck = false;
    el.setAttribute('aria-label', 'Arkadaş kodu ya da takma ad');
    Object.assign(el.style, { position: 'fixed', left: '0', bottom: '0', width: '120px', height: '28px', opacity: '0', fontSize: '16px', zIndex: '10' });
    document.body.appendChild(el);
    const guncelle = () => { this.hata.setText(''); metin.setText(el.value + (Math.floor(this.time.now / 450) % 2 ? '|' : '')); };
    el.addEventListener('input', guncelle);
    for (const t of ['keydown', 'keyup', 'keypress']) el.addEventListener(t, (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.ekle(); } });
    this.time.addEvent({ delay: 450, loop: true, callback: guncelle });
    guncelle();
    this.events.once('shutdown', () => el.remove());
    setTimeout(() => { try { el.focus(); } catch {} }, 60);
    this.ekleD = dugme(this, W / 2 + 70, py + 126, 120, 28, 'Ekle', () => this.ekle(), { size: 13 });
    dugme(this, W / 2 - 70, py + 126, 120, 28, 'Vazgeç', () => this.bitir(null), { ...notr, size: 13 });
  }
  bitir(durum) { if (this.kapandi) return; this.kapandi = true; this.scene.stop(); this.d.onBitti?.(durum); }
  async ekle() {
    if (this.mesgul) return;
    const v = this.input_.value.trim();
    if (!v) { this.hata.setColor('#E8513F').setText('Bir kod ya da takma ad yaz.'); return; }
    this.mesgul = true; this.ekleD.setEnabled(false); this.hata.setColor('#A88472').setText('Gönderiliyor…');
    try {
      const durum = await arkadasEkle(v);
      if (this.kapandi) return;
      this.bitir(durum);
    } catch (e) {
      if (this.kapandi) return;
      this.mesgul = false; this.ekleD.setEnabled(true);
      this.hata.setColor('#E8513F').setText(e.kod === 'bulunamadi' ? 'Bu kod ya da adla bir oyuncu bulunamadı.' : sunucuHataMetni(e.kod));
    }
  }
}
export const eklemeSonucu = (d) => SONUC[d] || '';
