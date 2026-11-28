import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, odulSatir, ucus, zipla, pop, saatMetni, notr } from './ortak.js';
import { TAKVIM, takvimDurum, takvimAl, CARK, carkHazir, carkCevir, carkEkHakVer } from '../meta/gunluk.js';
import { odulluIste, hak, REKLAM_VAR } from '../meta/reklam.js';
import { odulMetni } from '../meta/ekonomi.js';
import { geceyarisinaKalanMs } from '../meta/ortak.js';

const RENK = [0xFFF1E6, 0xE9F5C4, 0xD3EEFB, 0xFFE9A8];

export class Daily extends Phaser.Scene {
  constructor() { super('Daily'); }
  init(d) { this.sekme = d?.sekme === 'cark' ? 'cark' : 'takvim'; }
  create() {
    const W = temel(this);
    this.W = W;
    baslik(this, W, 'Günlük Ödül', { anahtar: true });
    this.sekmeB = [
      dugme(this, W / 2 - 78, 52, 150, 24, 'Giriş Ödülü', () => this.git('takvim'), { size: 12, icon: 'icon-gift', iconSize: 14 }),
      dugme(this, W / 2 + 78, 52, 150, 24, 'Şans Çarkı', () => this.git('cark'), { size: 12, icon: 'icon-wheel', iconSize: 14 }),
    ];
    this.kutu = this.add.container(0, 0);
    this.git(this.sekme);
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.zaman && this.zaman() });
  }
  git(s) {
    this.sekme = s; this.zaman = null;
    this.sekmeB[0].setColors(s === 'takvim' ? C.green : C.panel, s === 'takvim' ? C.greenD : C.edge);
    this.sekmeB[1].setColors(s === 'cark' ? C.green : C.panel, s === 'cark' ? C.greenD : C.edge);
    this.sekmeB[0].nokta(takvimDurum().alinabilir); this.sekmeB[1].nokta(carkHazir());
    this.kutu.removeAll(true);
    s === 'takvim' ? this.takvim() : this.cark();
  }

  takvim() {
    const W = this.W, c = this.kutu;
    const d = takvimDurum();
    const pad = 10, gap = 5, cw = (W - pad * 2 - gap * 6) / 7, top = 70, ch = 112;
    TAKVIM.forEach((o, i) => {
      const x = pad + i * (cw + gap), cx = x + cw / 2;
      const alindi = d.alindi ? i <= d.idx : i < d.idx;
      const bugun = i === d.idx;
      const g = this.add.graphics();
      g.fillStyle(bugun ? C.greenD : o.buyuk ? C.goldD : C.edge).fillRoundedRect(x, top + 3, cw, ch, 6);
      g.fillStyle(alindi ? C.grey : bugun ? 0xEAF6C8 : o.buyuk ? 0xFFE9A8 : C.panel).fillRoundedRect(x, top, cw, ch, 6);
      c.add(g);
      c.add(yazi(this, cx, top + 12, `Gün ${i + 1}`, 11, C.text, { bold: true }));
      // ödül öğeleri dikey
      const ogeler = [];
      if (o.coins) ogeler.push(['icon-coin', o.coins]);
      if (o.gems) ogeler.push(['icon-gem', o.gems]);
      if (o.keys) ogeler.push(['icon-key', o.keys]);
      ogeler.forEach(([ik, n], k) => {
        const yy = top + 34 + k * 22 - (ogeler.length - 1) * 0 ;
        c.add(ikon(this, ik, cx - 12, yy, 18));
        c.add(yazi(this, cx + 2, yy, String(n), 12, C.text, { ox: 0, bold: true }));
      });
      if (o.buyuk) c.add(yazi(this, cx, top + ch - 10, 'BÜYÜK ÖDÜL', 9, C.goldD, { bold: true }));
      if (alindi) c.add(ikon(this, 'icon-check', cx, top + ch - 22, 26));
    });
    const info = d.alindi ? `Seri: ${d.seri} gün. Yarın yeni ödül seni bekliyor.` : d.bozuldu ? 'Serin bozuldu, takvim baştan başlıyor.' : d.seri ? `Seri: ${d.seri} gün. Bozmadan devam et!` : 'Her gün gel, 7. gün büyük ödül ve sandık seni bekliyor.';
    c.add(yazi(this, W / 2, top + ch + 22, info, 12, C.soft));
    const b = dugme(this, W / 2, 232, 220, 40, d.alinabilir ? 'Ödülü Al' : 'Bugün alındı', (btn) => {
      const r = takvimAl(); if (!r) return;
      const cx = pad + r.idx * (cw + gap) + cw / 2;
      ucus(this, cx, top + 40, '+ ' + odulMetni(r.odul), C.greenD, 13);
      this.time.delayedCall(500, () => this.git('takvim'));
    }, { size: 15 });
    b.setEnabled(d.alinabilir);
    if (d.alinabilir) this.tweens.add({ targets: b, scale: 1.05, duration: 600, yoyo: true, repeat: -1 });
    c.add(b);
    if (!d.alinabilir) {
      const t = yazi(this, W / 2, 258, '', 10, C.soft); c.add(t);
      this.zaman = () => { const ms = geceyarisinaKalanMs(); if (ms < 1500) this.scene.restart({ sekme: 'takvim' }); t.setText(`Sonraki ödül ${saatMetni(ms)} sonra`); };
      this.zaman();
    }
  }

  cark() {
    const W = this.W, c = this.kutu;
    const R = 82, cx = W - R - 40, cy = 160, n = CARK.length, dil = 360 / n;
    const wheel = this.add.container(cx, cy);
    const g = this.add.graphics();
    g.fillStyle(C.edge).fillCircle(0, 3, R + 6);
    g.fillStyle(C.text).fillCircle(0, 0, R + 5);
    CARK.forEach((s, i) => {
      g.fillStyle(RENK[i % 4]);
      g.slice(0, 0, R, Phaser.Math.DegToRad(-90 + i * dil), Phaser.Math.DegToRad(-90 + (i + 1) * dil), false).fillPath();
    });
    g.lineStyle(1, C.edge);
    for (let i = 0; i < n; i++) { const a = Phaser.Math.DegToRad(-90 + i * dil); g.lineBetween(0, 0, Math.cos(a) * R, Math.sin(a) * R); }
    wheel.add(g);
    CARK.forEach((s, i) => {
      const mid = Phaser.Math.DegToRad(-90 + i * dil + dil / 2);
      const [ik, v] = s.coins ? ['icon-coin', s.coins] : s.gems ? ['icon-gem', s.gems] : ['icon-key', s.keys];
      const sub = this.add.container(Math.cos(mid) * R * 0.66, Math.sin(mid) * R * 0.66);
      sub.rotation = mid + Math.PI / 2;
      sub.add([ikon(this, ik, 0, -9, 17), yazi(this, 0, 8, String(v), 12, C.text, { bold: true })]);
      wheel.add(sub);
    });
    const hub = this.add.graphics(); hub.fillStyle(C.text).fillCircle(0, 0, 9); hub.fillStyle(C.panel).fillCircle(0, 0, 5);
    wheel.add(hub);
    c.add(wheel);
    const ok = this.add.graphics();
    ok.fillStyle(C.redD).fillTriangle(cx - 9, cy - R - 12, cx + 9, cy - R - 12, cx, cy - R + 8);
    ok.fillStyle(C.red).fillTriangle(cx - 7, cy - R - 12, cx + 7, cy - R - 12, cx, cy - R + 4);
    ok.setDepth(5); c.add(ok);

    const lx = 20, lw = cx - R - 40 - lx;
    const mx = lx + lw / 2;
    c.add(yazi(this, mx, 96, 'Şans Çarkı', 18, C.text, { bold: true }));
    c.add(yazi(this, mx, 120, 'Günde 1 ücretsiz çevirme', 11, C.soft));
    this.sonuc = yazi(this, mx, 188, '', 13, C.greenD, { bold: true, wrap: lw });
    c.add(this.sonuc);
    const hazir = carkHazir();
    const b = dugme(this, mx, 150, Math.min(170, lw), 40, hazir ? 'ÇEVİR' : 'Yarın tekrar', () => {
      const r = carkCevir(); if (!r) return;
      b.setEnabled(false);
      this.sekmeB[1].nokta(false);
      const hedef = 360 * 5 - (r.idx * dil + dil / 2) + Phaser.Math.Between(-12, 12);
      this.tweens.add({ targets: wheel, angle: hedef, duration: 3200, ease: 'Cubic.easeOut', onComplete: () => {
        this.sonuc.setText('Kazandın: ' + odulMetni(r.dilim)); zipla(this, this.sonuc);
        ucus(this, cx, cy - 20, '+ ' + odulMetni(r.dilim), C.greenD, 14);
        b.setLabel('Yarın tekrar');
      } });
    }, { size: 16 });
    b.setEnabled(hazir);
    c.add(b);
    if (!hazir && REKLAM_VAR) {
      const ek = dugme(this, mx, 218, Math.min(190, lw), 28, 'Reklamla 1 çevirme', async () => {
        if (this.mesgul) return; this.mesgul = true;
        if (await odulluIste('cark')) { carkEkHakVer(); this.mesgul = false; if (this.scene.isActive()) this.git('cark'); } else this.mesgul = false;
      }, { size: 12, icon: 'icon-gift', iconSize: 14, fill: C.blue, edge: C.blueD, text: C.white });
      ek.setEnabled(hak('cark') > 0); c.add(ek);
    }
    if (!hazir) { const t = yazi(this, mx, 188, '', 11, C.soft); c.add(t); this.zaman = () => t.setText(`Sonraki çevirme ${saatMetni(geceyarisinaKalanMs())} sonra`); this.zaman(); }
  }
}
