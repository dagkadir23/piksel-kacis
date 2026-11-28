import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, canliKarakter, sayi, notr, kaydir, engel, NADIR_RENK } from './ortak.js';
import { surukleme } from '../res.js';
import { SKINLER, NADIRLIK, skinBul, sahip, satinAl, sec, PARCA_GEREK, gununTeklifi, fiyatOf, TEKLIF_INDIRIM } from '../meta/magaza.js';
import { getSave, getSkin } from '../meta/save.js';
import { toast } from '../meta/ortak.js';
import { URUNLER, SKULAR, urunBul, sahipKalici, urunAl, geriYukleAkis, odulMetniOzet } from '../meta/satin.js';
import { hak, odulluIste, OZEL_LIMIT, GUNLUK_LIMIT, ELMAS_ODUL, reklamsizMi } from '../meta/reklam.js';
import { ekle } from '../meta/ekonomi.js';
import { carkEkHakVer } from '../meta/gunluk.js';
import { urunler, magazaVar } from '../platform/yerel.js';
import { SADE } from '../config.js';

let fiyatlar = null; // { sku: '₺29,99' } — köprüden bir kez alınır
const SEKMELER = SADE ? [['karakter', 'Karakterler']] : [['karakter', 'Karakterler'], ['paket', 'Paketler'], ['ucretsiz', 'Ücretsiz']]; // sade sürümde gerçek para / reklam sekmeleri yok
const para = (f) => (f.coins ? { ik: 'icon-coin', n: f.coins, tur: 'coins' } : { ik: 'icon-gem', n: f.gems, tur: 'gems' });

export class Shop extends Phaser.Scene {
  constructor() { super('Shop'); }
  init(d) { this.sekme = d?.sekme || 'karakter'; }
  create() {
    const W = temel(this);
    this.W = W;
    this.mesgul = false;
    baslik(this, W, 'Mağaza', { anahtar: true });
    // sekmeler (kaydırılan içeriğin üstünde kalsın)
    engel(this, 0, 34, W, 30, 15);
    this.sekmeD = SEKMELER.map(([k, ad], i) => dugme(this, W / 2 + (i - (SEKMELER.length - 1) / 2) * 154, 50, 148, 24, ad, () => this.git(k), { size: 12 }).setDepth(16));
    this.alan = kaydir(this, 0, 66, W, H - 66);
    this.kutu = this.alan.c;
    this.git(this.sekme);
    if (!SADE && !fiyatlar) urunler(SKULAR).then((l) => { fiyatlar = {}; for (const u of l) fiyatlar[u.sku] = u.fiyat; if (this.scene.isActive() && this.sekme === 'paket') this.git('paket', true); }).catch(() => { fiyatlar = {}; });
  }
  git(k, koru) {
    this.sekme = k;
    this.sekmeD.forEach((d, i) => { const a = SEKMELER[i][0] === k; d.setColors(a ? C.green : C.panel, a ? C.greenD : C.edge); });
    this.kutu.removeAll(true);
    this._canli = []; this._canliT?.remove(); this._canliT = null;
    const h = k === 'karakter' ? this.karakterler() : k === 'paket' ? this.paketler() : this.ucretsiz();
    this.alan.ayarla(h + 8);
    if (!koru) this.alan.git(0);
  }

  // ---- Karakterler ----
  karakterler() {
    const W = this.W, c = this.kutu, sv = getSave();
    const pad = 8, gap = 6, kol = W >= 560 ? 5 : 4, cw = (W - pad * 2 - gap * (kol - 1)) / kol, ch = 122;
    const teklif = gununTeklifi();
    SKINLER.forEach((k, i) => {
      const x = pad + (i % kol) * (cw + gap), y = 4 + Math.floor(i / kol) * (ch + gap), cx = x + cw / 2;
      const giyili = getSkin() === k.id, bende = sahip(k.id);
      const g = this.add.graphics();
      g.fillStyle(giyili ? C.greenD : C.edge).fillRoundedRect(x, y + 3, cw, ch, 7);
      g.fillStyle(giyili ? 0xEAF6C8 : C.panel).fillRoundedRect(x, y, cw, ch, 7);
      g.fillStyle(C.bg).fillRoundedRect(x + 5, y + 20, cw - 10, 52, 5);
      c.add(g);
      c.add(yazi(this, cx, y + 11, k.ad, 12, C.text, { bold: true }));
      const o = canliKarakter(this, k.id, cx, y + 50, 2.5);
      if (!bende) o.setAlpha?.(0.55);
      c.add(o);
      if (!bende) c.add(ikon(this, 'icon-lock', x + cw - 14, y + 30, 13));
      c.add(yazi(this, cx, y + 83, NADIRLIK[k.nadirlik], 12, NADIR_RENK[k.nadirlik], { bold: true }));
      if (teklif === k.id) { const e = yazi(this, x + 6, y + 30, `-%${TEKLIF_INDIRIM * 100}`, 12, C.white, { ox: 0, bold: true }); const bg = this.add.graphics().fillStyle(C.red).fillRoundedRect(x + 2, y + 23, e.width + 8, 15, 4); c.add([bg, e]); }
      const z = this.add.zone(cx, y + 40, cw, 78).setInteractive();
      z.on('pointerup', (p) => { if (surukleme(this, p) < 12) this.onizleme(k.id); });
      c.add(z);
      const by = y + ch - 17;
      if (bende) {
        const b = dugme(this, cx, by, cw - 12, 24, giyili ? 'Giyildi' : 'Seç', () => { sec(k.id); this.git('karakter', true); }, giyili ? { size: 12 } : { ...notr, size: 12 });
        if (giyili) b.disableInteractive();
        c.add(b);
      } else c.add(this.fiyatDugmesi(k, cx, by, cw - 12));
    });
    return 4 + Math.ceil(SKINLER.length / kol) * (ch + gap);
  }
  fiyatDugmesi(k, x, y, w) {
    const f = fiyatOf(k), p = para(f), sv = getSave();
    const yeter = sv[p.tur] >= p.n;
    return dugme(this, x, y, w, 24, sayi(p.n), () => this.satinAlKarakter(k.id), { icon: p.ik, iconSize: 14, size: 12, ...(yeter ? {} : { fill: C.grey, edge: C.greyD, text: C.soft }) });
  }
  satinAlKarakter(id) {
    const k = skinBul(id), f = fiyatOf(k), p = para(f), sv = getSave();
    if (sv[p.tur] < p.n) { toast(p.tur === 'coins' ? `Yetersiz altın: ${p.n - sv.coins} altın daha gerek` : `Yetersiz elmas: ${p.n - sv.gems} elmas daha gerek`, p.ik); return; }
    if (satinAl(id).ok) { toast(`${k.ad} artık senin!`, 'icon-shop'); this.onizlemeKapat(); this.git('karakter', true); }
  }
  // Büyük, animasyonlu önizleme penceresi
  onizleme(id) {
    this.onizlemeKapat();
    const W = this.W, k = skinBul(id), bende = sahip(id);
    const m = this.mod = this.add.container(0, 0).setDepth(60);
    const zem = this.add.rectangle(W / 2, H / 2, W, H, 0x3A2A24, 0.6).setInteractive();
    const pw = 340, ph = 216, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    const g = this.add.graphics();
    g.fillStyle(C.edge).fillRoundedRect(px, py + 3, pw, ph, 8); g.fillStyle(C.panel).fillRoundedRect(px, py, pw, ph, 8);
    g.fillStyle(C.bg).fillRoundedRect(px + 14, py + 14, 130, ph - 28, 6);
    m.add([zem, g]);
    const o = canliKarakter(this, id, px + 79, py + ph / 2 + 10, 6);
    this.tweens.add({ targets: o, y: o.y - 6, duration: 220, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    m.add(o);
    const tx = px + 160, tw = pw - 174;
    m.add(yazi(this, tx, py + 28, k.ad, 20, C.text, { ox: 0, bold: true }));
    m.add(yazi(this, tx, py + 50, NADIRLIK[k.nadirlik], 14, NADIR_RENK[k.nadirlik], { ox: 0, bold: true }));
    const not = k.nadirlik === 'efsane' ? 'Efsane Karakterler paketiyle de açılır. Yalnızca görünüş, oyunda avantaj vermez.' : 'Yalnızca görünüş; oyunda avantaj vermez.';
    m.add(yazi(this, tx, py + 66, not, 12, C.soft, { ox: 0, oy: 0, wrap: tw }));
    const by = py + ph - 24;
    if (bende) m.add(dugme(this, tx + tw / 2, by - 32, tw, 26, getSkin() === id ? 'Giyildi' : 'Seç', () => { sec(id); this.onizlemeKapat(); this.git('karakter', true); }, { size: 13 }));
    else {
      const f = fiyatOf(k), p = para(f), efsane = k.nadirlik === 'efsane';
      m.add(dugme(this, tx + tw / 2, by - (efsane ? 64 : 32), tw, 26, sayi(p.n), () => this.satinAlKarakter(id), { icon: p.ik, iconSize: 16, size: 14 }));
      if (efsane) m.add(dugme(this, tx + tw / 2, by - 32, tw, 26, 'Paketlere git', () => { this.onizlemeKapat(); this.git('paket'); }, { ...notr, size: 12 }));
    }
    m.add(dugme(this, tx + tw / 2, by, tw, 26, 'Kapat', () => this.onizlemeKapat(), { ...notr, size: 12 }));
  }
  onizlemeKapat() { if (this.mod) { this.mod.destroy(true); this.mod = null; } }

  // ---- Paketler ----
  paketler() {
    const W = this.W, c = this.kutu, pad = 10, rw = W - pad * 2;
    let y = 4;
    const magaza = magazaVar();
    const fiyatMetni = (sku) => (magaza ? fiyatlar?.[sku] || '…' : 'Uygulamada');
    if (!magaza) { c.add(yazi(this, W / 2, y + 8, 'Satın alma, Zıpzıp Macera mağaza (Play) sürümünde açılır.', 12, C.red)); y += 22; }
    // başlangıç paketi vitrini
    if (!sahipKalici('baslangic_paketi')) {
      const u = urunBul('baslangic_paketi');

      const g = this.add.graphics(); g.fillStyle(C.goldD).fillRoundedRect(pad, y + 3, rw, 58, 7); g.fillStyle(0xFFE9A8).fillRoundedRect(pad, y, rw, 58, 7); c.add(g);
      c.add(ikon(this, 'icon-gift', pad + 28, y + 29, 30));
      c.add(yazi(this, pad + 54, y + 16, u.ad, 16, C.text, { ox: 0, bold: true }));
      c.add(yazi(this, pad + 54, y + 38, u.aciklama, 12, C.text, { ox: 0 }));
      { const bb = dugme(this, pad + rw - 56, y + 29, 98, 30, fiyatMetni(u.sku), () => this.al(u.sku), { size: 13 }); if (!magaza) bb.setEnabled(false); c.add(bb); }
      y += 66;
    }
    // günün teklifi
    const tid = gununTeklifi();
    if (tid) {
      const k = skinBul(tid), f = fiyatOf(k), p = para(f), eski = para(k.fiyat);
      const g = this.add.graphics(); g.fillStyle(C.edge).fillRoundedRect(pad, y + 3, rw, 52, 7); g.fillStyle(C.panel).fillRoundedRect(pad, y, rw, 52, 7); c.add(g);
      c.add(canliKarakter(this, tid, pad + 30, y + 26, 2.5));
      c.add(yazi(this, pad + 60, y + 14, `Günün teklifi: ${k.ad}`, 14, C.text, { ox: 0, bold: true }));
      c.add(yazi(this, pad + 60, y + 34, `Bu hafta %${TEKLIF_INDIRIM * 100} indirimli (normal ${sayi(eski.n)})`, 12, C.red, { ox: 0 }));
      const sv = getSave(), yeter = sv[p.tur] >= p.n;
      c.add(dugme(this, pad + rw - 56, y + 26, 98, 28, sayi(p.n), () => this.satinAlKarakter(tid), { icon: p.ik, iconSize: 14, size: 13, ...(yeter ? {} : { fill: C.grey, edge: C.greyD, text: C.soft }) }));
      y += 60;
    }
    const ikonlar = { elmas_80: 'icon-gem', elmas_250: 'icon-gem', elmas_700: 'icon-gem', altin_5000: 'icon-coin', karakter_paketi: 'icon-star', reklamsiz: 'icon-lock' };
    for (const u of URUNLER) {
      if (u.sku === 'baslangic_paketi') continue;
      const g = this.add.graphics(); g.fillStyle(C.edge).fillRoundedRect(pad, y + 3, rw, 42, 7); g.fillStyle(C.panel).fillRoundedRect(pad, y, rw, 42, 7); c.add(g);
      c.add(ikon(this, ikonlar[u.sku] || 'icon-star', pad + 24, y + 21, 24));
      c.add(yazi(this, pad + 48, y + 13, u.ad, 14, C.text, { ox: 0, bold: true }));
      c.add(yazi(this, pad + 48, y + 30, u.aciklama, 12, C.soft, { ox: 0 }));
      const bende = u.tur === 'kalici' && sahipKalici(u.sku);
      const b = dugme(this, pad + rw - 56, y + 21, 98, 28, bende ? 'Sahipsin' : fiyatMetni(u.sku), () => this.al(u.sku), { size: 13 });
      if (bende || !magaza) b.setEnabled(false);
      c.add(b);
      y += 48;
    }
    { const gb = dugme(this, W / 2, y + 20, 240, 28, 'Satın alımları geri yükle', () => this.geriYukle(), { ...notr, size: 12 }); if (!magaza) gb.setEnabled(false); c.add(gb); }
    return y + 40;
  }
  async al(sku) {
    if (this.mesgul) return;
    this.mesgul = true;
    const r = await urunAl(sku);
    this.mesgul = false;
    if (r.ok) toast(`Satın alındı: ${odulMetniOzet(r.ozet)}`, 'icon-shop');
    else if (!r.iptal) toast(r.hata, 'icon-shop');
    if (this.scene.isActive()) this.git(this.sekme, true);
  }
  async geriYukle() {
    if (this.mesgul) return;
    this.mesgul = true;
    const r = await geriYukleAkis();
    this.mesgul = false;
    toast(!r.ok ? r.hata : r.n ? `${r.n} ürün geri yüklendi` : 'Geri yüklenecek yeni ürün bulunamadı', 'icon-shop');
    if (this.scene.isActive()) this.git(this.sekme, true);
  }

  // ---- Ücretsiz ----
  ucretsiz() {
    const W = this.W, c = this.kutu, pad = 10, rw = W - pad * 2;
    let y = 4;
    const sv = getSave();
    const bilgi = reklamsizMi() ? 'Reklamsızsın: ödüller reklam izlemeden verilir.' : `Bugünkü ödüllü reklam hakkın: ${hak('devam')} / ${GUNLUK_LIMIT}`;
    c.add(yazi(this, W / 2, y + 8, bilgi, 12, C.soft));
    y += 22;
    const satir = (ik, ad, alt, etiket, fn, acik = true) => {
      const g = this.add.graphics(); g.fillStyle(C.edge).fillRoundedRect(pad, y + 3, rw, 46, 7); g.fillStyle(C.panel).fillRoundedRect(pad, y, rw, 46, 7); c.add(g);
      c.add(ikon(this, ik, pad + 24, y + 23, 26));
      c.add(yazi(this, pad + 50, y + 14, ad, 14, C.text, { ox: 0, bold: true }));
      c.add(yazi(this, pad + 50, y + 33, alt, 12, C.soft, { ox: 0 }));
      const b = dugme(this, pad + rw - 62, y + 23, 112, 30, etiket, fn, { size: 12, icon: reklamsizMi() ? undefined : 'icon-gift', iconSize: 14 });
      b.setEnabled(acik);
      c.add(b);
      y += 54;
    };
    satir('icon-gem', 'Ücretsiz elmas', `${ELMAS_ODUL} elmas  ·  bugün ${hak('elmas')}/${OZEL_LIMIT.elmas} hak`, 'Al', async () => {
      if (this.mesgul) return; this.mesgul = true;
      if (await odulluIste('elmas')) { ekle('gems', ELMAS_ODUL); toast(`+${ELMAS_ODUL} elmas`, 'icon-gem'); }
      this.mesgul = false; if (this.scene.isActive()) this.git('ucretsiz', true);
    }, hak('elmas') > 0);
    satir('icon-key', 'Sandık anahtarı', `1 anahtar  ·  bugün ${hak('anahtar')}/${OZEL_LIMIT.anahtar} hak`, 'Al', async () => {
      if (this.mesgul) return; this.mesgul = true;
      if (await odulluIste('anahtar')) { ekle('keys', 1); toast('+1 anahtar', 'icon-key'); }
      this.mesgul = false; if (this.scene.isActive()) this.git('ucretsiz', true);
    }, hak('anahtar') > 0);
    satir('icon-wheel', 'Ek çark çevirme', `1 çevirme  ·  bugün ${hak('cark')}/${OZEL_LIMIT.cark} hak`, 'Al', async () => {
      if (this.mesgul) return; this.mesgul = true;
      if (await odulluIste('cark')) { carkEkHakVer(); toast('Ek çevirme hakkı kazandın', 'icon-wheel'); }
      this.mesgul = false; if (this.scene.isActive()) this.git('ucretsiz', true);
    }, hak('cark') > 0);
    const g2 = this.add.graphics(); g2.fillStyle(C.edge).fillRoundedRect(pad, y + 3, rw, 46, 7); g2.fillStyle(C.panel).fillRoundedRect(pad, y, rw, 46, 7); c.add(g2);
    c.add(ikon(this, 'icon-gift', pad + 24, y + 23, 26));
    c.add(yazi(this, pad + 50, y + 14, 'Günlük ödül', 14, C.text, { ox: 0, bold: true }));
    c.add(yazi(this, pad + 50, y + 33, 'Her gün gir, seri bozulmasın', 12, C.soft, { ox: 0 }));
    c.add(dugme(this, pad + rw - 62, y + 23, 112, 30, 'Aç', () => this.scene.start('Daily'), { ...notr, size: 12 }));
    return y + 58;
  }
}
