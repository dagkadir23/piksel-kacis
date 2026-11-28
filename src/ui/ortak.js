// UI yardımcıları: renkler, yazı, panel, düğme, ikon, sayaç, kaydırma. Dokular yoksa Graphics ile çizer.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { getSave, getSetting } from '../meta/save.js';
import { baslat } from '../meta/index.js';
import { bolumSayisiKur } from '../meta/basarim.js';
import { VIEW_H, MAX_LEVEL } from '../config.js';
import { RES, fitUiCamera, mantiksal, surukleme } from '../res.js';
import { gecisGerek, gecisGosterildi } from '../meta/reklam.js';
import { reklamGecis } from '../platform/yerel.js';

export const H = VIEW_H;
export const C = {
  bg: 0xFCDFCD, panel: 0xFFF1E6, panelD: 0xE9C3AB, edge: 0xD9A98F, text: 0x6B4A3A, soft: 0xA88472, white: 0xFFFFFF,
  green: 0xA8D84E, greenD: 0x86B534, red: 0xE8513F, redD: 0xB93A2B, blue: 0x3FB8E8, blueD: 0x2A93BF,
  gold: 0xFDBB1E, goldD: 0xD79612, grey: 0xD8C4B8, greyD: 0xBFA99B,
};
export const FONT = '"Tiny5", sans-serif';
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const sayi = (n) => Math.round(n).toLocaleString('tr-TR');
export const sure = (ms) => { const t = Math.round(ms / 100) / 10; const m = Math.floor(t / 60); const s = (t - m * 60).toFixed(1); return m ? `${m}:${s.padStart(4, '0')}` : `${s} sn`; };

// ---- bölüm sayısı (dosyalardan) ----
const dosyalar = import.meta.glob('../levels/*.json', { eager: true, query: '?url', import: 'default' });
const numaralar = Object.keys(dosyalar).map((k) => +(k.match(/level-(\d+)\.json/)?.[1] || 0)).filter((n) => n && n <= MAX_LEVEL);
export const BOLUM_SAYISI = numaralar.length ? Math.max(...numaralar) : 5;
export const bolumVar = (id) => (numaralar.length ? numaralar.includes(id) : id <= 5);
bolumSayisiKur(BOLUM_SAYISI);

// Her sahnenin başında çağrılır: kamerayı mantıksal alana oturtur, mantıksal genişliği (RES.w) döndürür.
// Ekran boyutu değişirse sahne aynı verilerle yeniden kurulur.
export function temel(s) {
  baslat();
  // Phaser sahne nesnesini yeniden kullanır: önceki ziyaretten kalan "meşgul/gidiyor" bayrakları düğmeleri ölü bırakıyordu
  // (ikinci bölüm sonunda "Sonraki Bölüm" hiçbir şey yapmıyor, oyun donmuş görünüyordu).
  s._gidiyor = false; s.mesgul = false; s.mesgulRovans = false; s.rovansMesgul = false;
  fitUiCamera(s);
  const W = RES.w, key = RES.key;
  const f = () => { if (RES.key !== key && s.scene.isActive()) s.scene.restart(s.sys.settings.data); };
  s.scale.on('resize', f);
  s.events.once('shutdown', () => s.scale.off('resize', f));
  s.input.topOnly = true;
  return W;
}
export const kayitDinle = (s, fn) => { bus.on('save:changed', fn); s.events.once('shutdown', () => bus.off('save:changed', fn)); };
export const vibre = (ms = 15) => { if (getSetting('haptics')) try { navigator.vibrate?.(ms); } catch {} };

export function yazi(s, x, y, text, size = 12, renk = C.text, o = {}) {
  size = Math.max(size, 12); // 270 px yükseklikli tuvalde daha küçük yazı okunmaz
  const t = s.add.text(x, y, text, {
    fontFamily: FONT, fontSize: size + 'px', color: hex(renk), fontStyle: 'normal',
    align: o.align || 'center', wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.satir ?? 2,
  }); // çözünürlük: kamera zoom'u (src/res.js yaması) → doku pikseli = cihaz pikseli, keskin
  t.setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
  return t;
}
export function panel(s, x, y, w, h, o = {}) {
  const g = s.add.graphics();
  const r = o.r ?? 5, d = o.golge ?? 3;
  g.fillStyle(o.edge ?? C.edge, 1).fillRoundedRect(x, y + d, w, h, r);
  g.fillStyle(o.fill ?? C.panel, 1).fillRoundedRect(x, y, w, h, r);
  return g;
}
// Giriş yakalayan görünmez alan (kaydırılan içeriğin dışına taşan düğmeleri engeller)
export function engel(s, x, y, w, h, depth = 20) {
  return s.add.zone(x + w / 2, y + h / 2, w, h).setInteractive().setDepth(depth);
}

// ---- ikonlar ----
const CIZ = {
  coin: (g) => { g.fillStyle(C.goldD).fillCircle(0, 0, 7.5); g.fillStyle(C.gold).fillCircle(0, 0, 6); g.fillStyle(C.goldD).fillRect(-1, -3.5, 2, 7); },
  gem: (g) => { g.fillStyle(C.blueD).fillPoints([{ x: 0, y: -8 }, { x: 7, y: -2 }, { x: 0, y: 8 }, { x: -7, y: -2 }], true); g.fillStyle(C.blue).fillPoints([{ x: 0, y: -6 }, { x: 5, y: -2 }, { x: 0, y: 5 }, { x: -5, y: -2 }], true); },
  heart: (g) => { g.fillStyle(C.red).fillCircle(-3.5, -2, 4).fillCircle(3.5, -2, 4).fillTriangle(-7.4, -0.5, 7.4, -0.5, 0, 7.5); },
  lock: (g) => { g.lineStyle(2, C.soft).strokeRoundedRect(-4, -8, 8, 9, 3); g.fillStyle(C.soft).fillRoundedRect(-6, -2, 12, 9, 2); g.fillStyle(C.panel).fillRect(-1, 1, 2, 3); },
  star: (g) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.4 : 8; p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); } g.fillStyle(C.gold).fillPoints(p, true); },
  quest: (g) => { g.fillStyle(C.panelD).fillRoundedRect(-6, -8, 12, 16, 2); g.fillStyle(C.white).fillRect(-4, -6, 8, 12); g.fillStyle(C.soft).fillRect(-3, -4, 6, 1.5).fillRect(-3, -1, 6, 1.5).fillRect(-3, 2, 4, 1.5); },
  shop: (g) => { g.fillStyle(C.red).fillRoundedRect(-7, -3, 14, 10, 2); g.lineStyle(2, C.redD).strokeRoundedRect(-3.5, -8, 7, 6, 2); g.fillStyle(C.white).fillRect(-1, 0, 2, 2); },
  gift: (g) => { g.fillStyle(C.red).fillRect(-7, -2, 14, 9); g.fillStyle(C.redD).fillRect(-8, -5, 16, 4); g.fillStyle(C.gold).fillRect(-1.5, -5, 3, 12); g.fillStyle(C.gold).fillRect(-5, -8, 4, 3).fillRect(1, -8, 4, 3); },
  sound: (g) => { g.fillStyle(C.text).fillRect(-7, -3, 4, 6).fillTriangle(-3, -3, 3, -8, 3, 8).fillTriangle(-3, 3, -3, -3, 3, 8); g.lineStyle(1.5, C.text).beginPath().arc(3, 0, 4, -1, 1).strokePath(); },
  chest: (g) => { g.fillStyle(0x9C6B4E).fillRoundedRect(-8, -3, 16, 11, 2); g.fillStyle(0xB98366).fillRoundedRect(-8, -8, 16, 7, 3); g.fillStyle(C.gold).fillRect(-8, -2, 16, 2); g.fillStyle(C.gold).fillRect(-2, -3, 4, 5); },
  key: (g) => { g.fillStyle(C.goldD).fillCircle(-4, -3, 4.5); g.fillStyle(C.panel).fillCircle(-4, -3, 1.8); g.fillStyle(C.goldD).fillRect(-1, -1, 9, 3).fillRect(4, 1, 2, 4).fillRect(7, 1, 2, 3); },
  gear: (g) => { g.fillStyle(C.text).fillCircle(0, 0, 6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.fillRect(Math.cos(a) * 6.5 - 1.5, Math.sin(a) * 6.5 - 1.5, 3, 3); } g.fillStyle(C.panel).fillCircle(0, 0, 2.5); },
  trophy: (g) => { g.fillStyle(C.gold).fillRoundedRect(-5, -8, 10, 8, 2).fillRect(-1.5, 0, 3, 4).fillRect(-5, 4, 10, 3); g.lineStyle(1.5, C.goldD).strokeCircle(-6, -4, 2.5).strokeCircle(6, -4, 2.5); },
  wheel: (g) => { g.fillStyle(C.blue).fillCircle(0, 0, 8); g.fillStyle(C.gold).slice(0, 0, 8, 0, Math.PI / 2, false).fillPath(); g.fillStyle(C.red).slice(0, 0, 8, Math.PI, Math.PI * 1.5, false).fillPath(); g.fillStyle(C.white).fillCircle(0, 0, 2); },
  user: (g) => { g.fillStyle(C.text).fillCircle(0, -3, 4.5); g.fillRoundedRect(-7, 3, 14, 6, 3); g.fillStyle(C.panel).fillCircle(0, -3, 2); },
  board: (g) => { g.fillStyle(C.gold).fillRect(-3, -7, 6, 14); g.fillStyle(C.edge).fillRect(-8, -2, 5, 9).fillRect(3, 1, 5, 6); g.fillStyle(C.text).fillRect(-8, 7, 16, 1.5); },
  back: (g) => { g.fillStyle(C.text).fillTriangle(-7, 0, 0, -7, 0, 7).fillRect(-1, -2.5, 8, 5); },
  check: (g) => { g.lineStyle(3, C.greenD).beginPath().moveTo(-6, 0).lineTo(-2, 5).lineTo(6, -5).strokePath(); },
  map: (g) => { g.fillStyle(C.green).fillRoundedRect(-8, -6, 16, 12, 2); g.fillStyle(C.greenD).fillRect(-8, -1, 16, 2); g.fillStyle(C.red).fillCircle(3, -2, 2); },
};
export function ikon(s, key, x, y, size = 16) {
  const tk = key.startsWith('icon-') ? key : 'icon-' + key;
  if (s.textures.exists(tk) && s.textures.get(tk).key !== '__MISSING') {
    const im = s.add.image(x, y, tk);
    im.setScale(size / Math.max(im.width, im.height));
    return im;
  }
  if (key === 'chest' && s.textures.exists('chest')) {
    const im = s.add.image(x, y, 'chest', s.textures.get('chest').frameTotal > 2 ? 0 : undefined);
    im.setScale(size / Math.max(im.width, im.height));
    return im;
  }
  const ad = key.replace(/^icon-/, '');
  const g = s.add.graphics({ x, y });
  (CIZ[ad] || CIZ.star)(g);
  g.setScale(size / 16);
  return g;
}

// ---- düğme ----
export function dugme(s, x, y, w, h, label, onClick, o = {}) {
  const renk = { fill: o.fill ?? C.green, edge: o.edge ?? C.greenD, text: o.text ?? C.text };
  const c = s.add.container(x, y);
  const g = s.add.graphics();
  const t = yazi(s, 0, -1, label, o.size ?? 14, renk.text, { bold: o.bold ?? true });
  c.add([g, t]);
  let ic = null;
  if (o.icon) {
    ic = ikon(s, o.icon, 0, -1, o.iconSize ?? Math.min(h - 10, 20));
    c.add(ic);
  }
  const yerle = () => {
    if (ic) { const tw = label ? t.width : 0; const isz = (o.iconSize ?? Math.min(h - 10, 20)); const tot = isz + (label ? 5 + tw : 0); ic.x = -tot / 2 + isz / 2; t.x = -tot / 2 + isz + 5 + tw / 2; if (!label) ic.x = 0; }
  };
  yerle();
  let basili = false, acik = true, dy = 0;
  const ciz = () => {
    g.clear();
    const f = acik ? renk.fill : C.grey, e = acik ? renk.edge : C.greyD;
    const d = basili ? 1 : 3;
    g.fillStyle(e).fillRoundedRect(-w / 2, -h / 2 + (basili ? 2 : 0) + d, w, h, 6);
    g.fillStyle(f).fillRoundedRect(-w / 2, -h / 2 + (basili ? 2 : 0), w, h, 6);
    t.y = -1 + (basili ? 2 : 0);
    if (ic) ic.y = -1 + (basili ? 2 : 0);
    t.setColor(hex(acik ? renk.text : C.soft));
  };
  ciz();
  c.setSize(w, h + 3).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => { basili = true; ciz(); });
  c.on('pointerout', () => { if (basili) { basili = false; ciz(); } });
  c.on('pointerup', (p) => {
    if (!basili) return; basili = false; ciz();
    if (surukleme(s, p) < 12 && acik && onClick) { vibre(10); onClick(c); }
  });
  c.setEnabled = (b) => { acik = b; ciz(); return c; };
  c.setLabel = (l) => { label = l; t.setText(l); yerle(); return c; };
  c.setColors = (fill, edge, text) => { renk.fill = fill; renk.edge = edge; if (text !== undefined) renk.text = text; ciz(); return c; };
  c.nokta = (b) => {
    if (!c._nokta) { c._nokta = s.add.graphics(); c._nokta.fillStyle(C.redD).fillCircle(w / 2 - 4, -h / 2 + 4, 6.5); c._nokta.fillStyle(C.red).fillCircle(w / 2 - 4, -h / 2 + 3, 5.5); c.add(c._nokta); }
    c._nokta.setVisible(!!b);
    return c;
  };
  c.label = t;
  return c;
}
export const kirmizi = { fill: C.red, edge: C.redD, text: C.white };
export const mavi = { fill: C.blue, edge: C.blueD, text: C.white };
export const notr = { fill: C.panel, edge: C.edge, text: C.text };

// ---- üst çubuk + sayaçlar ----
export function sayaclar(s, x, y, o = {}) { // x,y = sağ üst köşe
  const items = [];
  const mk = (tur, ikn, renk, ofs) => {
    const w = 62;
    const px = x - ofs - w;
    panel(s, px, y, w, 22, { fill: C.panel, r: 11, golge: 2 });
    ikon(s, ikn, px + 12, y + 11, 15);
    const t = yazi(s, px + 22, y + 11, '0', 12, C.text, { bold: true, ox: 0, oy: 0.5 });
    items.push({ tur, t, ix: px + 12, iy: y + 11 });
    return t;
  };
  mk('coins', 'icon-coin', C.gold, 0);
  mk('gems', 'icon-gem', C.blue, 68);
  if (o.anahtar) mk('keys', 'icon-key', C.gold, 136);
  const yenile = () => { const sv = getSave(); for (const i of items) if (i.t.active) i.t.setText(sayi(sv[i.tur])); };
  yenile();
  kayitDinle(s, yenile);
  const api = { yenile, pos: (tur) => { const i = items.find((q) => q.tur === tur); return i ? { x: i.ix, y: i.iy } : { x: x - 30, y: y + 11 }; } };
  s.sayac = api;
  return api;
}
export function baslik(s, W, metin, o = {}) {
  panel(s, 0, 0, W, 34, { fill: C.panel, edge: C.edge, r: 0, golge: 3 }).setDepth(10);
  engel(s, 0, 0, W, 38, 11);
  const g = dugme(s, 36, 17, 56, 26, '', () => (o.geri ? o.geri() : s.scene.start('Menu')), { icon: 'icon-back', fill: C.panelD, edge: C.edge, size: 12 });
  g.setDepth(12);
  const t = yazi(s, W / 2, 17, metin, 16, C.text, { bold: true }).setDepth(12);
  if (!o.sayacYok) { const sy = sayaclar(s, W - 6, 6, o); sy.t = t; }
  return t;
}

// ---- animasyonlar ----
export function ucus(s, x, y, text, renk = C.text, boyut = 14) {
  const t = yazi(s, x, y, text, boyut, renk, { bold: true }).setDepth(100);
  s.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => t.destroy() });
}
export function sayTween(s, t, from, to, ms = 600, bicim = sayi, onit) {
  const o = { v: from };
  s.tweens.add({ targets: o, v: to, duration: ms, ease: 'Sine.easeOut', onUpdate: () => t.active && t.setText(bicim(o.v)), onComplete: () => { t.active && t.setText(bicim(to)); onit && onit(); } });
}
export function pop(s, obj) {
  const b = obj.scale;
  s.tweens.add({ targets: obj, scale: { from: b * 0.5, to: b }, duration: 220, ease: 'Back.easeOut' });
}
export function zipla(s, obj) { s.tweens.add({ targets: obj, scale: obj.scale * 1.15, duration: 90, yoyo: true, ease: 'Sine.easeOut' }); }

// ---- ilerleme çubuğu ----
export function cubuk(s, x, y, w, h, oran, renk = C.green) {
  const g = s.add.graphics();
  g.fillStyle(C.panelD).fillRoundedRect(x, y, w, h, h / 2);
  if (oran > 0) g.fillStyle(renk).fillRoundedRect(x, y, Math.max(h, w * Math.min(1, oran)), h, h / 2);
  return g;
}

// ---- kaydırılabilir alan ----
export function kaydir(s, x, y, w, h) {
  const c = s.add.container(x, y);
  const m = s.make.graphics({ add: false });
  m.fillStyle(0xffffff).fillRect(x, y, w, h);
  c.setMask(m.createGeometryMask());
  const st = { y: 0, icH: h, vel: 0, down: false, sy: 0, moved: false };
  const clamp = (v) => Math.min(0, Math.max(-(Math.max(0, st.icH - h)), v));
  const uygula = (v) => { st.y = clamp(v); c.y = y + st.y; };
  // İşaretçi tuval (cihaz) pikselinde gelir → mantıksal koordinata çevrilir
  const lp = (p) => mantiksal(s, p.x, p.y);
  const inRect = (p) => { const q = lp(p); return q.x >= x && q.x <= x + w && q.y >= y && q.y <= y + h; };
  s.input.on('pointerdown', (p) => { if (inRect(p)) { st.down = true; st.sy = lp(p).y; st.vel = 0; st.moved = false; } });
  s.input.on('pointermove', (p) => {
    if (!st.down || !p.isDown) return;
    const py = lp(p).y;
    const d = py - st.sy;
    if (Math.abs(py - mantiksal(s, p.downX, p.downY).y) > 6) st.moved = true;
    if (st.moved) { uygula(st.y + d); st.vel = d; }
    st.sy = py;
  });
  const bit = () => { st.down = false; };
  s.input.on('pointerup', bit); s.input.on('pointerupoutside', bit);
  s.input.on('wheel', (p, o, dx, dy) => { if (inRect(p)) uygula(st.y - dy * 0.5); });
  const upd = () => { if (!st.down && Math.abs(st.vel) > 0.3) { uygula(st.y + st.vel); st.vel *= 0.92; } };
  s.events.on('update', upd);
  s.events.once('shutdown', () => { s.events.off('update', upd); m.destroy(); });
  return { c, ayarla: (icH) => { st.icH = icH; uygula(st.y); }, git: (v) => uygula(-v) };
}

// ---- oyuncu görseli ----
export function oyuncuGorsel(s, skin, x, y, olcek = 3) {
  const k = 'player-' + skin;
  if (s.textures.exists(k)) return s.add.sprite(x, y, k, 0).setScale(olcek);
  if (skin === 'blue' && s.textures.exists('tiles')) return s.add.image(x, y, 'tiles', 45).setScale(olcek);
  const renk = { green: 0x6FBF3E, red: 0xE8513F, yellow: 0xFDBB1E, purple: 0x9B6BD6, blue: 0x3FB8E8 }[skin] || C.blue;
  const c = s.add.container(x, y);
  const g = s.add.graphics();
  g.fillStyle(renk).fillRect(-6, -2, 12, 9).fillRect(-5, -7, 3, 6).fillRect(2, -7, 3, 6).fillRect(-6, -2, 12, 5);
  g.fillStyle(0x3A2A24).fillRect(-3, 1, 2, 2).fillRect(2, 1, 2, 2);
  c.add(g).setScale(olcek * 1.0);
  return c;
}

// Karakter avatarı (sıralama/arkadaş satırları: 3. kare, alt ortası); doku yoksa yedek görsel
export function avatar(s, karakter, x, y, olcek = 1.2) {
  const tx = 'player-' + (karakter || 'blue');
  if (s.textures.exists(tx) && s.textures.get(tx).frameTotal >= 6) return s.add.image(x, y, tx, 3).setOrigin(0.5, 1).setScale(olcek);
  const o = oyuncuGorsel(s, karakter || 'blue', x, y, olcek);
  o.setOrigin?.(0.5, 1);
  return o;
}

// ödül satırı: [ikon sayı] [ikon sayı] ... sağa hizalı, container'a eklenir; toplam genişliği döner
export function odulSatir(s, cont, xSag, y, odul, o = {}) {
  const sz = o.boyut ?? 11;
  const ogeler = [];
  if (odul.coins) ogeler.push(['icon-coin', sayi(odul.coins)]);
  if (odul.gems) ogeler.push(['icon-gem', sayi(odul.gems)]);
  if (odul.keys) ogeler.push(['icon-key', sayi(odul.keys)]);
  let x = xSag;
  for (let i = ogeler.length - 1; i >= 0; i--) {
    const [ik, n] = ogeler[i];
    const t = yazi(s, x, y, n, sz, C.text, { ox: 1, bold: true });
    const ic = ikon(s, ik, x - t.width - 9, y, sz + 5);
    cont.add([t, ic]);
    x -= t.width + 9 + 11 + 6;
  }
  return xSag - x;
}
export function dunyaPos(obj) { const m = obj.getWorldTransformMatrix(); return { x: m.tx, y: m.ty }; }
export const saatMetni = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); const p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(t / 3600))}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`; };

// Animasyonlu karakter (ayakta ↔ zıplama kareleri). Sahne başına tek zamanlayıcı; yok edilen nesneler atlanır.
export function canliKarakter(s, id, x, y, olcek = 3) {
  const o = oyuncuGorsel(s, id, x, y, olcek);
  const k = 'player-' + id;
  if (!o.setFrame || !s.textures.exists(k) || s.textures.get(k).frameTotal < 6) return o;
  o.setFrame(3);
  if (!s._canliSifir) { s._canliSifir = true; s.events.once('shutdown', () => { s._canli = []; s._canliT = null; s._canliSifir = false; }); } // sahne yeniden açılınca eski zamanlayıcı kalmasın
  (s._canli ||= []).push(o);
  if (!s._canliT) {
    s._canliT = s.time.addEvent({ delay: 220, loop: true, callback: () => {
      s._canliK = (s._canliK || 0) ^ 1;
      s._canli = s._canli.filter((q) => q.active);
      for (const q of s._canli) q.setFrame(3 + s._canliK);
    } });
  }
  return o;
}

// Bölüm sonrası sahne geçişi: gerekirse önce geçiş reklamı (reklamsız sahibi/erken bölümlerde yok).
export function sahneGit(s, anahtar, veri) {
  if (s._gidiyor) return;
  s._gidiyor = true;
  const git = () => { s.scene.stop('Katman'); if (s.scene.isActive() || s.sys.isPaused()) s.scene.start(anahtar, veri); else s._gidiyor = false; };
  if (gecisGerek()) {
    gecisGosterildi();
    // Reklam katmanı hangi nedenle olursa olsun cevap vermezse oyun beklemesin: en çok 6 sn
    let bitti = false;
    const bir = () => { if (!bitti) { bitti = true; git(); } };
    setTimeout(bir, 6000);
    reklamGecis().then(bir, bir);
  } else s.scene.start(anahtar, veri);
}
// Nadirlik etiketi: ad + renk
export const NADIR_RENK = { sira: C.soft, nadir: C.blueD, efsane: C.goldD };
