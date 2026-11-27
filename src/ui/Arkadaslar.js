import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, avatar, sayi, notr, kirmizi, kaydir, engel, sure } from './ortak.js';
import { getSave } from '../meta/save.js';
import { arkadasListe, arkadasYanit, arkadasSil, olaylariGordu, ozetSifirla, profilGuncelle, sunucuHataMetni } from '../platform/sunucu.js';
import { paylas } from '../platform/yerel.js';
import { toast } from '../meta/ortak.js';
import { eklemeSonucu } from './ArkadasEkle.js';
import { rakipleBaslat } from './Yaris.js';

const SATIR = 30;

export class Arkadaslar extends Phaser.Scene {
  constructor() { super('Arkadaslar'); }
  create() {
    const W = temel(this);
    this.W = W;
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    baslik(this, W, 'Arkadaşlar', { anahtar: true });
    // sol: kendi kodun + ekle
    const lx = 10, lw = 168, top = 42;
    panel(this, lx, top, lw, 218, { r: 7 });
    yazi(this, lx + lw / 2, top + 18, 'Arkadaş kodun', 12, C.soft);
    this.kodT = yazi(this, lx + lw / 2, top + 44, '', 26, C.text, { bold: true });
    this.paylasD = dugme(this, lx + lw / 2, top + 76, 140, 28, 'Paylaş', () => this.paylas(), { size: 13, ...notr });
    this.add.graphics().fillStyle(C.edge).fillRect(lx + 12, top + 98, lw - 24, 2);
    dugme(this, lx + lw / 2, top + 124, 148, 32, 'Arkadaş ekle', () => this.scene.launch('ArkadasEkle', { onBitti: (d) => this.eklendi(d) }), { size: 14 });
    yazi(this, lx + lw / 2, top + 168, 'Arkadaşının kodunu ya da\ntakma adını yazarak ekle.', 12, C.soft, { wrap: lw - 16 });
    this.sayiT = yazi(this, lx + lw / 2, top + 204, '', 12, C.soft);
    this.kodGoster();
    // sağ: liste
    const rx = lx + lw + 10, rw = W - rx - 10;
    this.rx = rx; this.rw = rw;
    panel(this, rx, top, rw, 218, { r: 7 });
    this.alan = kaydir(this, rx + 4, top + 4, rw - 8, 210);
    this.kutu = this.alan.c;
    this.yukle();
  }
  async kodGoster() {
    const p = getSave().profil;
    if (!p.arkadasKodu) { this.kodT.setText('…'); try { await profilGuncelle(); } catch {} }
    if (!this.kodT?.active) return;
    const k = getSave().profil.arkadasKodu;
    this.kodT.setText(k || '------');
    this.paylasD.setEnabled(!!k);
    if (!k) this.kodNot = yazi(this, 94, 133, 'Sunucuya bağlanınca oluşur', 12, C.soft);
  }
  async paylas() {
    const kod = getSave().profil.arkadasKodu;
    if (!kod) return;
    try { const r = await paylas(`Zıpzıp Macera'da arkadaşım ol! Kodum: ${kod}`); if (r === 'kopyalandi') toast('Davet metni panoya kopyalandı', 'icon-star'); }
    catch { toast('Paylaşılamadı', 'icon-star'); }
  }
  eklendi(d) { if (!d) return; toast(eklemeSonucu(d), 'icon-star'); ozetSifirla(); if (this.scene.isActive()) this.yukle(); }

  async yukle() {
    const sira = this.yuk = (this.yuk || 0) + 1;
    this.kutu.removeAll(true);
    this.kutu.add(yazi(this, this.rw / 2 - 4, 40, 'Yükleniyor…', 14, C.soft));
    this.alan.ayarla(0);
    let r = null;
    try { r = await arkadasListe(); } catch { r = null; }
    if (!this.scene.isActive() || this.yuk !== sira) return;
    this.kutu.removeAll(true);
    if (!r) {
      this.kutu.add(yazi(this, this.rw / 2 - 4, 50, 'Arkadaşlara şu an ulaşılamıyor.\nİnternetini kontrol edip tekrar dene.', 13, C.soft, { wrap: this.rw - 30 }));
      this.kutu.add(dugme(this, this.rw / 2 - 4, 110, 140, 28, 'Tekrar dene', () => this.yukle(), { size: 13 }));
      this.alan.ayarla(0);
      return;
    }
    this.sayiT.setText(`Arkadaş: ${r.arkadaslar.length}/100`);
    this.ciz(r);
    // olayları görüldü say (nokta söner); satırlar bu açılışta görünür kalır
    const son = r.olaylar.reduce((m, o) => Math.max(m, o.zaman), 0);
    if (son && !r.onbellek) olaylariGordu(son);
  }

  ciz(r) {
    const c = this.kutu, w = this.rw - 8;
    let y = 2;
    const bolum = (metin) => { c.add(yazi(this, 6, y + 8, metin, 12, C.soft, { ox: 0, bold: true })); y += 20; };
    const zemin = (yy, vurgu) => {
      const g = this.add.graphics();
      g.fillStyle(C.edge).fillRoundedRect(0, yy + 2, w, SATIR - 4, 5); g.fillStyle(vurgu ? 0xEAF6C8 : C.white).fillRoundedRect(0, yy, w, SATIR - 4, 5);
      c.add(g);
    };
    if (r.onbellek) { c.add(yazi(this, w / 2, y + 8, 'Çevrimdışısın: son kayıtlı liste gösteriliyor.', 12, C.goldD, { bold: true, wrap: w - 10 })); y += 22; }
    const olaylar = r.olaylar.filter((o) => o.tur === 'rekor-kirildi').slice(0, 5);
    if (r.gelen.length) {
      bolum(`Gelen istekler (${r.gelen.length})`);
      for (const o of r.gelen) {
        zemin(y, true);
        c.add(avatar(this, o.karakter, 18, y + SATIR - 7, 1.1));
        c.add(yazi(this, 34, y + 13, o.ad, 13, C.text, { ox: 0, bold: true }));
        c.add(dugme(this, w - 92, y + 13, 70, 22, 'Kabul', () => this.yanit(o, true), { size: 12 }));
        c.add(dugme(this, w - 30, y + 13, 50, 22, 'Ret', () => this.yanit(o, false), { size: 12, ...notr }));
        y += SATIR;
      }
      y += 4;
    }
    if (olaylar.length) {
      bolum('Rekorunu kıranlar');
      for (const o of olaylar) {
        zemin(y);
        c.add(yazi(this, 8, y + 13, `${o.ad}: ${o.bolum}. bölüm, ${sure(o.sureMs)}`, 12, C.text, { ox: 0, wrap: w - 100 }));
        c.add(dugme(this, w - 38, y + 13, 66, 22, 'Rövanş', () => this.rovans(o), { size: 12, ...kirmizi }));
        y += SATIR;
      }
      y += 4;
    }
    bolum(`Arkadaşlar (${r.arkadaslar.length})`);
    if (!r.arkadaslar.length) { c.add(yazi(this, w / 2, y + 22, 'Henüz arkadaşın yok.\nKodunu paylaş ya da arkadaşının kodunu yaz.', 12, C.soft, { wrap: w - 20 })); y += 54; }
    for (const o of r.arkadaslar) {
      zemin(y);
      c.add(avatar(this, o.karakter, 18, y + SATIR - 7, 1.1));
      c.add(yazi(this, 34, y + 8, o.ad, 13, C.text, { ox: 0, bold: true }));
      c.add(yazi(this, 34, y + 19, `Bölüm ${o.enIleriBolum || 0}  ·  ${sayi(o.yildiz || 0)} elmas`, 12, C.soft, { ox: 0 }));
      const sil = dugme(this, w - 28, y + 13, 46, 22, 'Sil', () => this.sil(o, sil), { size: 12, ...notr });
      c.add(sil);
      y += SATIR;
    }
    if (r.giden.length) {
      y += 4;
      bolum(`Gönderilen istekler (${r.giden.length})`);
      for (const o of r.giden) {
        zemin(y);
        c.add(avatar(this, o.karakter, 18, y + SATIR - 7, 1.1));
        c.add(yazi(this, 34, y + 13, o.ad, 13, C.text, { ox: 0, bold: true }));
        c.add(yazi(this, w - 8, y + 13, 'Bekliyor', 12, C.soft, { ox: 1 }));
        y += SATIR;
      }
    }
    this.alan.ayarla(y + 6); this.alan.git(0);
  }
  async yanit(o, kabul) {
    if (this.mesgul) return; this.mesgul = true;
    try { await arkadasYanit(o.oyuncuId, kabul); toast(kabul ? `${o.ad} artık arkadaşın` : 'İstek reddedildi', 'icon-star'); ozetSifirla(); await this.yukle(); }
    catch (e) { toast(sunucuHataMetni(e.kod), 'icon-star'); }
    this.mesgul = false;
  }
  // İki dokunuşla silme: ilk dokunuş "Emin misin?", 3 sn içinde ikinci dokunuş siler
  async sil(o, d) {
    if (this.mesgul) return;
    if (d._onay) {
      this.mesgul = true;
      try { await arkadasSil(o.oyuncuId); toast(`${o.ad} arkadaşlıktan çıkarıldı`, 'icon-star'); ozetSifirla(); await this.yukle(); }
      catch (e) { toast(sunucuHataMetni(e.kod), 'icon-star'); }
      this.mesgul = false; return;
    }
    d._onay = true; d.setLabel('Emin?'); d.setColors(C.red, C.redD, C.white);
    this.time.delayedCall(3000, () => { if (d.active) { d._onay = false; d.setLabel('Sil'); d.setColors(C.panel, C.edge, C.text); } });
  }
  async rovans(o) {
    if (this.mesgul) return; this.mesgul = true;
    if (!(await rakipleBaslat(this, o.bolum, { oyuncuId: o.oyuncuId }))) this.mesgul = false;
  }
}
