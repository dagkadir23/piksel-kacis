import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, notr } from './ortak.js';
import { adDogrula, rastgeleAd, adAl, adKoy } from '../meta/profil.js';
import { profilGuncelle } from '../platform/sunucu.js';

// Takma ad penceresi. Phaser'da metin girişi yok: gizli bir HTML <input> odaklanır (mobil klavye açılır),
// yazılan metin kutuya yansıtılır. init: { ilk: bool (ilk sorma: "Şimdi değil" → Oyuncu####), onBitti(ad|null) }
export class AdPenceresi extends Phaser.Scene {
  constructor() { super('AdPenceresi'); }
  init(d) { this.d = d || {}; }
  create() {
    const W = temel(this);
    this.scene.bringToTop();
    this.mesgul = false; this.kapandi = false;
    const ilk = !!this.d.ilk;
    this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 340, ph = 150, px = W / 2 - pw / 2, py = 8; // klavye altı kapatsın diye üstte
    panel(this, px, py, pw, ph, { r: 8 });
    yazi(this, W / 2, py + 20, ilk ? 'Takma adını seç' : 'Takma adını değiştir', 16, C.text, { bold: true });
    yazi(this, W / 2, py + 40, '3-16 karakter: harf, rakam veya _', 12, C.soft);
    // giriş kutusu
    const kx = px + 20, kw = pw - 40, ky = py + 54;
    const kutu = this.add.graphics();
    kutu.fillStyle(C.edge).fillRoundedRect(kx, ky + 2, kw, 30, 5); kutu.fillStyle(C.white).fillRoundedRect(kx, ky, kw, 30, 5);
    const metin = yazi(this, kx + 8, ky + 15, '', 16, C.text, { ox: 0, bold: true });
    this.hata = yazi(this, W / 2, py + 96, '', 12, C.red, { wrap: pw - 30 });
    this.alan = this.add.zone(kx + kw / 2, ky + 15, kw, 30).setInteractive();
    this.alan.on('pointerup', () => this.input_?.focus());
    // gizli HTML girişi
    const el = this.input_ = document.createElement('input');
    el.type = 'text'; el.maxLength = 16; el.autocomplete = 'off'; el.autocapitalize = 'words'; el.spellcheck = false;
    el.value = this.d.baslangic ?? (adAl() || '');
    el.setAttribute('aria-label', 'Takma ad');
    Object.assign(el.style, { position: 'fixed', left: '0', bottom: '0', width: '120px', height: '28px', opacity: '0', fontSize: '16px', zIndex: '10' });
    document.body.appendChild(el);
    const guncelle = () => { this.hata.setText(''); metin.setText(el.value + (Math.floor(this.time.now / 450) % 2 ? '|' : '')); };
    el.addEventListener('input', guncelle);
    // Phaser (Hud) A/D/W/Boşluk tuşlarını pencere düzeyinde yakalar; yazmayı engellemesin
    for (const t of ['keydown', 'keyup', 'keypress']) el.addEventListener(t, (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.kaydet(); } });
    this.time.addEvent({ delay: 450, loop: true, callback: guncelle });
    guncelle();
    this.events.once('shutdown', () => el.remove());
    setTimeout(() => { try { el.focus(); } catch {} }, 60);
    // düğmeler
    this.kaydetD = dugme(this, W / 2 + 70, py + 126, 120, 28, 'Kaydet', () => this.kaydet(), { size: 13 });
    dugme(this, W / 2 - 70, py + 126, 120, 28, ilk ? 'Şimdi değil' : 'Vazgeç', () => this.atla(), { ...notr, size: 13 });
  }
  bitir(ad) { if (this.kapandi) return; this.kapandi = true; this.scene.stop(); this.d.onBitti?.(ad); }
  atla() {
    if (this.mesgul) return;
    if (this.d.ilk) { const ad = adAl() || rastgeleAd(); adKoy(ad, true); this.bitir(ad); } else this.bitir(null);
  }
  async kaydet() {
    if (this.mesgul) return;
    const v = adDogrula(this.input_.value);
    if (!v.ok) { this.hata.setText(v.hata); return; }
    this.mesgul = true; this.kaydetD.setEnabled(false); this.hata.setColor('#A88472').setText('Kaydediliyor…');
    const r = await profilGuncelle({ ad: v.ad });
    if (this.kapandi) return;
    if (!r.ok) { this.mesgul = false; this.kaydetD.setEnabled(true); this.hata.setColor('#E8513F').setText(r.hata); return; }
    adKoy(v.ad, true);
    this.bitir(v.ad);
  }
}
