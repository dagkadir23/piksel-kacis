import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, ikon, sayi, sure, sayTween, ucus, pop, zipla, kirmizi, notr, BOLUM_SAYISI, sahneGit } from './ortak.js';
import { onComplete, raporSonucu } from '../meta/akis.js';
import { gecisSay, odulluIste, hak } from '../meta/reklam.js';
import { ekle } from '../meta/ekonomi.js';
import { adSorulmali } from '../meta/profil.js';
import { motivasyonMetni } from '../platform/sunucu.js';
import { ilerlemeler, metin } from '../meta/gorevler.js';
import { getSave } from '../meta/save.js';
import { rakipOdulu, farkMetni, sureVirgul, yerelHayalet } from '../meta/hayalet.js';
import { UNLOCKS } from '../config.js';

const NEDEN = { dead: 'Canın bitti', caught: 'Canavar seni yakaladı', fell: 'Boşluğa düştün' };

export class Result extends Phaser.Scene {
  constructor() { super('Result'); }
  init(d) { this.p = d || { levelId: 1 }; }

  create() {
    const W = temel(this);
    this.W = W;
    if (!this.scene.isActive('Toast')) this.scene.launch('Toast');
    const p = this.p;
    gecisSay(p); // geçiş reklamı sayacı (aynı yük bir kez sayılır)
    if (p.failed) this.basarisiz(W, p); else this.basarili(W, p);
  }

  basarisiz(W, p) {
    panel(this, W / 2 - 150, 22, 300, 182, { r: 8 });
    yazi(this, W / 2, 54, 'Olmadı!', 28, C.red, { bold: true });
    yazi(this, W / 2, 86, `Bölüm ${p.levelId}`, 14, C.soft);
    yazi(this, W / 2, 114, NEDEN[p.reason] || 'Tekrar dene', 14, C.text, { bold: true });
    if (p.coins) { ikon(this, 'icon-coin', W / 2 - 52, 146, 18); yazi(this, W / 2 - 38, 146, `${sayi(p.coins)} altın toplamıştın`, 12, C.soft, { ox: 0 }); }
    yazi(this, W / 2, 178, 'Bir dahaki sefere olacak!', 12, C.soft);
    const tekrar = dugme(this, W / 2 + 62, 246, 120, 36, 'Tekrar Dene', () => sahneGit(this, 'Game', { levelId: p.levelId, rakip: p.rakipVeri || undefined }), { size: 13 });
    dugme(this, W / 2 - 62, 246, 100, 36, 'Menü', () => sahneGit(this, 'Menu'), { ...notr, size: 13 });
    this.tweens.add({ targets: tekrar, scale: 1.04, duration: 700, yoyo: true, repeat: -1 });
  }

  basarili(W, p) {
    const o = onComplete(p); // idempotent: bus zaten uyguladıysa aynı özet
    const sv = getSave();
    const solX = 14, sagX = W / 2 + 6, kolW = W / 2 - 20;
    yazi(this, W / 2, 18, 'Bölüm Tamamlandı!', 22, C.text, { bold: true });
    yazi(this, W / 2, 38, `Bölüm ${p.levelId}` + (o.timeMs ? `  ·  ${sure(o.timeMs)}` : ''), 11, C.soft);
    if (o.yeniRekor && !o.ilk) { const r = yazi(this, W - 12, 18, 'Yeni rekor!', 12, C.red, { bold: true, ox: 1 }); zipla(this, r); }

    // sol: ödül satırları
    panel(this, solX, 52, kolW, 150, { r: 6 });
    const sat = [['Toplanan altın', o.toplanan], ['Bölüm bonusu', o.bitirme]];
    if (o.ilkKez) sat.push(['İlk bitirme', o.ilkKez]);
    if (o.elmas) sat.push([`Elmas (${o.yeniElmas} yeni)`, o.elmas]);
    if (o.hasarsiz) sat.push(['Hasarsız bonus', o.hasarsiz]);
    this.satirlar = [];
    sat.forEach(([ad, n], i) => {
      const y = 68 + i * 20;
      const a = yazi(this, solX + 10, y, ad, 12, C.text, { ox: 0 });
      const v = yazi(this, solX + kolW - 10, y, '0', 14, C.text, { ox: 1, bold: true });
      a.setAlpha(0); v.setAlpha(0);
      this.time.delayedCall(250 + i * 260, () => { a.setAlpha(1); v.setAlpha(1); sayTween(this, v, 0, n, 400, (x) => '+' + sayi(x)); });
    });
    const ty = 188;
    this.add.graphics().fillStyle(C.edge).fillRect(solX + 8, ty - 14, kolW - 16, 2);
    const tAd = yazi(this, solX + 10, ty, 'Toplam', 13, C.text, { ox: 0, bold: true }).setAlpha(0);
    const tIk = ikon(this, 'icon-coin', solX + kolW - 74, ty, 16).setAlpha(0);
    const tV = yazi(this, solX + kolW - 10, ty, '0', 15, C.goldD, { ox: 1, bold: true }).setAlpha(0);
    const bekle = 300 + sat.length * 260;
    this.time.delayedCall(bekle, () => { tAd.setAlpha(1); tIk.setAlpha(1); tV.setAlpha(1); sayTween(this, tV, 0, o.toplam, 600, sayi, () => zipla(this, tV)); });

    // sağ: elmaslar
    yazi(this, sagX + kolW / 2, 62, 'Elmaslar', 12, C.soft);
    for (let k = 0; k < 3; k++) {
      const x = sagX + kolW / 2 - 40 + k * 40, y = 88;
      const sahip = sv.levels[p.levelId]?.gems?.includes(k) || (p.gems || []).includes(k);
      const yeni = o.yeniElmaslar?.includes(k);
      const ik = ikon(this, 'icon-gem', x, y, 26);
      if (!sahip) { ik.setAlpha(0.22); ik.setTint?.(0x887766); }
      else if (yeni) { ik.setAlpha(0); this.time.delayedCall(500 + k * 220, () => { ik.setAlpha(1); pop(this, ik); }); }
    }
    let ky = 116;
    const kart = (ik, txt, renk) => {
      panel(this, sagX, ky, kolW, 24, { fill: renk, edge: C.edge, r: 5, golge: 2 });
      ikon(this, ik, sagX + 16, ky + 12, 16);
      yazi(this, sagX + 30, ky + 12, txt, 11, C.text, { ox: 0, bold: true });
      ky += 29;
    };
    const yaris = this.yarisSonucu(p, kart, () => ky, (v) => { ky = v; }, sagX, kolW);
    if (o.anahtar) kart('icon-key', 'Anahtar kazandın!', C.panel);
    else kart('icon-key', `Sandık anahtarına ${getSave().chest ? 3 - getSave().chest.progress : 3} bölüm`, C.panel);
    const yeniOz = UNLOCKS.filter((u) => u.level === p.levelId + 1 && !sv.levels[p.levelId + 1]?.done);
    if (yeniOz.length && !yaris) kart('icon-star', `Yeni: ${yeniOz[0].ad}!`, 0xE9F5C4);
    // görevler
    const ilr = yaris ? [] : ilerlemeler().filter((x) => x.to !== undefined).slice(0, 3); // yarış satırları yer açsın diye görev satırları gizlenir
    ilr.forEach((x) => {
      const bitti = x.to >= x.q.target;
      yazi(this, sagX + 2, ky + 6, `${bitti ? 'Görev tamam: ' : 'Görev: '}${metin(x.q)}  ${x.to}/${x.q.target}`, 10, bitti ? C.greenD : C.soft, { ox: 0, wrap: kolW });
      ky += 15;
    });

    // butonlar
    const sonraki = p.levelId < BOLUM_SAYISI;
    const by = 244;
    dugme(this, solX + 52, by, 96, 36, 'Menü', () => sahneGit(this, 'Menu'), { ...notr, size: 13 });
    dugme(this, W / 2, by, 100, 36, 'Tekrar', () => sahneGit(this, 'Game', { levelId: p.levelId, rakip: this.tekrarRakip(p) }), { ...notr, size: 13 });
    const sb = sonraki
      ? dugme(this, W - 14 - 82, by, 164, 36, 'Sonraki Bölüm', () => sahneGit(this, 'Game', { levelId: p.levelId + 1 }), { size: 14 })
      : dugme(this, W - 14 - 82, by, 164, 36, 'Bölümler', () => sahneGit(this, 'LevelSelect'), { size: 14 });
    this.ekler(W, p, o, solX, sagX, kolW);
    this.tweens.add({ targets: sb, scale: 1.04, duration: 700, yoyo: true, repeat: -1 });
  }

  // Yarıştan dönen sonuç: "X'i 2,3 sn farkla geçtin" / "X'e 1,1 sn yetişemedin". Geçince ilk kez ise rövanş ödülü + reklamla 2 katı.
  tekrarRakip(p) {
    if (!p.yaris) return undefined;
    if (p.yaris.kimlik === 'ben') { // kendi hayaletin yeni rekorla güncellenmiş olabilir
      const h = yerelHayalet(p.levelId);
      return h ? { kimlik: 'ben', ad: 'Rekorun', karakter: p.yaris.karakter, sureMs: h.ms, veri: h.v } : undefined;
    }
    return p.rakipVeri || undefined;
  }
  yarisSonucu(p, kart, getKy, setKy, sagX, kolW) {
    const y = p.yaris;
    if (!y) return false;
    const fark = (p.timeMs || 0) - y.sureMs; // negatif = geçtim
    const ad = y.kimlik === 'ben' ? 'rekorunu' : `${y.ad}'i`;
    if (fark < 0) kart('icon-trophy', y.kimlik === 'ben' ? `Rekorunu ${sureVirgul(fark)} geçtin` : `${y.ad}'i ${sureVirgul(fark)} farkla geçtin`, 0xE9F5C4);
    else kart('icon-trophy', y.kimlik === 'ben' ? `Rekorun ${sureVirgul(fark)} uzağında` : `${y.ad}'e ${sureVirgul(fark)} yetişemedin`, C.panel);
    // rövanş ödülü: bölüm × arkadaş başına bir kez (sonuç ekranı yeniden kurulsa da aynı değer)
    if (p._rakipOdul === undefined) { p._rakipOdul = rakipOdulu(p.levelId, y.kimlik, fark); if (p._rakipOdul) ekle('coins', p._rakipOdul); }
    const odul = p._rakipOdul;
    if (odul > 0) {
      const ky = getKy();
      panel(this, sagX, ky, kolW, 24, { fill: 0xFFF3C4, edge: C.edge, r: 5, golge: 2 });
      ikon(this, 'icon-coin', sagX + 14, ky + 12, 15);
      yazi(this, sagX + 26, ky + 12, `Rövanş ödülü +${odul}`, 11, C.text, { ox: 0, bold: true });
      const iki = dugme(this, sagX + kolW - 40, ky + 12, 74, 20, p._ikiKatAlindi ? 'x2 alındı' : 'x2 reklam', async () => {
        if (this.mesgulRovans || p._ikiKatAlindi) return; this.mesgulRovans = true; iki.setEnabled(false);
        if (await odulluIste('rovans')) { ekle('coins', odul); p._ikiKatAlindi = true; iki.setLabel('x2 alındı'); ucus(this, sagX + kolW - 40, ky, `+${odul} altın`, C.goldD, 14); }
        else if (this.scene.isActive() && hak('rovans') > 0) iki.setEnabled(true);
        this.mesgulRovans = false;
      }, { size: 12, fill: C.blue, edge: C.blueD, text: C.white });
      if (p._ikiKatAlindi) iki.setEnabled(false);
      else if (hak('rovans') <= 0) iki.setVisible(false);
      setKy(ky + 29);
    }
    return true;
  }

  // Altını 2 katına çıkar (ödüllü reklam), sıralama satırı, takma ad isteme
  ekler(W, p, o, solX, sagX, kolW) {
    const ikiKat = dugme(this, solX + kolW / 2, 214, kolW, 22, `Altını 2 katına çıkar (+${sayi(o.toplam)})`, async () => {
      if (this.mesgul) return; this.mesgul = true; ikiKat.setEnabled(false);
      if (await odulluIste('ikiKat')) { ekle('coins', o.toplam); ucus(this, solX + kolW / 2, 200, `+${sayi(o.toplam)} altın`, C.goldD, 14); ikiKat.setLabel('2 katına çıktı!'); }
      else if (this.scene.isActive() && hak('ikiKat') > 0) ikiKat.setEnabled(true);
      this.mesgul = false;
    }, { size: 12, icon: 'icon-gift', iconSize: 14, fill: C.blue, edge: C.blueD, text: C.white });
    if (hak('ikiKat') <= 0) ikiKat.setVisible(false);
    // sıralama satırı: rapor yanıtı gelince (çevrimdışıysa hiç görünmez)
    const sr = yazi(this, sagX + kolW / 2, 214, '', 12, C.greenD, { bold: true, wrap: kolW });
    const rapor = raporSonucu(p);
    rapor?.then((r) => { const m = motivasyonMetni(r); if (m && sr.active) { sr.setText(m); zipla(this, sr); } });
    // takma ad: 2. bölüm bitişinde bir kez (atlanabilir)
    if (adSorulmali()) this.time.delayedCall(2200, () => { if (this.scene.isActive() && !this._gidiyor) this.scene.launch('AdPenceresi', { ilk: true }); });
  }
}
