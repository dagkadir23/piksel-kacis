import Phaser from 'phaser';
import { C, H, temel, yazi, panel, dugme, baslik, ikon, kaydir, engel, sure, BOLUM_SAYISI, bolumVar } from './ortak.js';
import { SADE } from '../config.js';
import { getSave, isLevelUnlocked, enYuksekAcik } from '../meta/save.js';
import { surukleme } from '../res.js';
import { yerelHayalet } from '../meta/hayalet.js';

const PER = 25, DUNYA = 6;
let sonDunya = 0;

export class LevelSelect extends Phaser.Scene {
  constructor() { super('LevelSelect'); }

  create() {
    const W = temel(this);
    const hedef = Math.min(enYuksekAcik(), DUNYA * PER);
    this.dunya = sonDunya || Math.ceil(hedef / PER);
    this.W = W;
    baslik(this, W, 'Bölümler');
    this.sekmeler = [];
    // dünya sekmeleri
    const tw = (W - 16 - 5 * 4) / 6;
    for (let d = 1; d <= DUNYA; d++) {
      const x = 8 + tw / 2 + (d - 1) * (tw + 4);
      const b = dugme(this, x, 52, tw, 24, `Dünya ${d}`, () => { sonDunya = d; this.dunya = d; this.liste(); this.sekmeBoya(); }, { size: 11, fill: C.panel, edge: C.edge });
      b.setDepth(12);
      this.sekmeler.push(b);
    }
    this.sekmeBoya();
    engel(this, 0, 36, W, 32, 11);
    this.alan = { x: 0, y: 68, w: W, h: H - 68 };
    this.k = kaydir(this, this.alan.x, this.alan.y, this.alan.w, this.alan.h);
    this.liste();
  }
  sekmeBoya() {
    this.sekmeler.forEach((b, i) => {
      const acik = i + 1 === this.dunya;
      b.setColors(acik ? C.green : C.panel, acik ? C.greenD : C.edge);
    });
  }
  liste() {
    const W = this.W, c = this.k.c;
    c.removeAll(true);
    const cols = 5, pad = 12, gap = 8, bw = (W - pad * 2 - gap * (cols - 1)) / cols, bh = 60;
    const mevcut = enYuksekAcik();
    const sv = getSave();
    for (let i = 0; i < PER; i++) {
      const id = (this.dunya - 1) * PER + i + 1;
      const cx = pad + bw / 2 + (i % cols) * (bw + gap), cy = 8 + bh / 2 + Math.floor(i / cols) * (bh + gap);
      const var_ = bolumVar(id);
      const acik = var_ && isLevelUnlocked(id);
      const kay = sv.levels[id];
      const sira = id === mevcut && var_;
      const g = this.add.graphics();
      g.fillStyle(sira ? C.greenD : acik ? C.edge : C.greyD).fillRoundedRect(cx - bw / 2, cy - bh / 2 + 3, bw, bh, 6);
      g.fillStyle(sira ? C.green : acik ? (kay?.done ? C.panel : C.white) : C.grey).fillRoundedRect(cx - bw / 2, cy - bh / 2, bw, bh, 6);
      c.add(g);
      c.add(yazi(this, cx - bw / 2 + 8, cy - bh / 2 + 6, String(id), 18, acik ? C.text : C.soft, { bold: true, ox: 0, oy: 0 }));
      if (acik) {
        // 3 elmas yuvası
        for (let k = 0; k < 3; k++) {
          const sx = cx - 15 + k * 15, sy = cy + 7;
          const al = kay?.gems?.includes(k);
          const ik = ikon(this, 'icon-gem', sx, sy, 13);
          if (!al) { ik.setAlpha ? ik.setAlpha(0.25) : null; ik.setTint?.(0x887766); }
          c.add(ik);
        }
        c.add(yazi(this, cx, cy + 23, kay?.bestMs ? sure(kay.bestMs) : (sira ? 'Sıradaki' : '—'), 10, C.soft));
        if (kay?.done) c.add(ikon(this, 'icon-star', cx + bw / 2 - 12, cy - bh / 2 + 12, 13));
      } else {
        c.add(ikon(this, 'icon-lock', cx, cy + 2, 22));
        if (!var_) c.add(yazi(this, cx, cy + 22, 'Yakında', 10, C.soft));
      }
      const z = this.add.zone(cx, cy, bw, bh).setInteractive();
      let dx = 0;
      z.on('pointerdown', (p) => { dx = p.y; });
      z.on('pointerup', (p) => {
        if (surukleme(this, p) > 12) return;
        if (acik) this.baslat(id);
        else if (var_) this.uyari('Önce önceki bölümü bitir');
        else this.uyari('Bu bölüm yakında geliyor');
      });
      c.add(z);
    }
    const rows = Math.ceil(PER / cols);
    this.k.ayarla(8 + rows * (bh + gap) + 8);
    this.k.git(0);
  }
  // Hayalet yarışı seçeneği olabilecek bölümde (kendi rekor hayaleti ya da arkadaşlar) seçim penceresi, yoksa doğrudan oyun
  baslat(id) {
    if (SADE) { this.scene.start('Game', { levelId: id }); return; }
    const ark = getSave().sunucu.arkadas?.arkadaslar?.length > 0;
    if (yerelHayalet(id) || (ark && getSave().profil.token)) this.scene.launch('Yaris', { levelId: id });
    else this.scene.start('Game', { levelId: id });
  }
  uyari(m) {
    if (this.up) this.up.destroy();
    this.up = yazi(this, this.W / 2, H - 22, m, 12, C.white, { bold: true }).setDepth(30);
    const bg = this.add.graphics().setDepth(29);
    bg.fillStyle(C.text, 0.92).fillRoundedRect(this.W / 2 - this.up.width / 2 - 10, H - 33, this.up.width + 20, 22, 6);
    this.tweens.add({ targets: [this.up, bg], alpha: 0, delay: 1100, duration: 300, onComplete: () => { bg.destroy(); } });
  }
}
