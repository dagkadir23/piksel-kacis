// Kalıp (chunk) kütüphanesi. Her kalıp: c (Ctx) üzerinde c.x'ten başlayıp ilerler, c.h (zemin yüzey satırı) güncellenir.
// Zemin yüzey satırı h: zemin karosu bu satırdan 16'ya kadar dolar; oyuncu h-1 satırında durur.
// Ayarlar (boşluk, yoğunluk) AYAR'dan c.A üzerinden okunur.

export const KALIPLAR = [];
const kalip = (ad, o, uret) => KALIPLAR.push({ ad, ...o, uret });

const lerp = (a, b, t) => a + (b - a) * t;

// c.gm(): zorluğa göre izin verilen en geniş boşluk; c.gap(min,extra): rastgele boşluk
// ---------------- Temel arazi ----------------
kalip('duzluk', { w: [1.5, 1, 1, 1, 0.6, 0.6], min: 6, chase: 1 }, c => {
  const s = c.flat(c.ri(2, 3));
  const n = c.ri(7, 11), s2 = c.flat(n);
  c.goldLine(s2 + 1, s2 + n - 2, c.h - 1);
  if (c.chance(0.5)) c.goldArc(s2 + 2, s2 + n - 3, c.h - 3, 1);
});

kalip('basamakYukari', { w: [1.2, 0.9, 0.9, 0.9, 0.9, 0.9], min: 6, chase: 1, ok: c => c.h >= c.A.zemin.min + 2, bias: c => Math.max(0.15, Math.min(4, c.h - 11)) }, c => {
  c.flat(c.ri(2, 3));
  const k = c.ri(2, 3);
  for (let i = 0; i < k; i++) {
    const up = Math.min(c.ri(1, 2), c.h - c.A.zemin.min); if (up <= 0) break;
    c.h -= up;
    const w = c.ri(3, 4), s = c.flat(w);
    c.goldLine(s, s + w - 1, c.h - 1);
    if (c.chance(0.3 * c.dens())) c.enemy('g', s + 1, c.h - 1, w >= 4);
  }
});

kalip('basamakAsagi', { w: [1.2, 0.9, 0.9, 0.9, 0.9, 0.9], min: 6, chase: 1, ok: c => c.h <= c.A.zemin.max - 2, bias: c => Math.max(0.15, Math.min(4, 13 - c.h)) }, c => {
  c.flat(c.ri(2, 3));
  const k = c.ri(2, 3);
  for (let i = 0; i < k; i++) {
    const dn = Math.min(c.ri(1, 2), c.A.zemin.max - c.h); if (dn <= 0) break;
    c.h += dn;
    const w = c.ri(3, 4), s = c.flat(w);
    c.goldLine(s, s + w - 1, c.h - 1);
  }
});

kalip('cukur', { w: [3, 2, 2, 2, 2, 2], min: 6, chase: 1 }, c => {
  c.flat(3);
  const g = c.gap(2, 0);
  const xa = c.x; c.x += g;
  c.goldArc(xa - 1, xa + g, c.h - 2, Math.min(3, 1 + Math.floor(g / 2)));
  if (g <= 4 && c.chance(0.4) && c.h > c.A.zemin.min) c.h -= 1;
  c.flat(c.ri(3, 4));
});

kalip('cukurCift', { w: [1, 1.5, 1.5, 1.5, 2, 2], min: 12, chase: 1 }, c => {
  c.flat(3);
  const g1 = c.gap(2, -1), xa = c.x; c.x += g1;
  c.goldArc(xa - 1, xa + g1, c.h - 2, 2);
  const iw = c.ri(2, 3), s = c.flat(iw);
  c.goldLine(s, s + iw - 1, c.h - 1);
  const g2 = c.gap(2, -1), xb = c.x; c.x += g2;
  c.goldArc(xb - 1, xb + g2, c.h - 2, 2);
  c.flat(3);
});

kalip('adalar', { w: [2, 2, 1.5, 1.5, 3, 2], min: 6, chase: 1 }, c => {
  c.flat(3);
  const n = c.ri(3, 4 + (c.d > 0.6 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const g = c.gap(2, -1), xa = c.x; c.x += g;
    let dh = c.pick([-1, 0, 0, 1]);
    if (g >= 4) dh = Math.min(dh, 0);
    const nh = c.h + dh; if (nh >= c.A.zemin.min && nh <= c.A.zemin.max) c.h = nh;
    c.goldArc(xa - 1, xa + g, Math.min(c.h, c.h - dh) - 2, 2);
    const iw = c.ri(2, 4), s = c.flat(iw);
    if (iw >= 3) c.goldLine(s, s + iw - 1, c.h - 1);
  }
  c.flat(2);
});

// '=' platformlarla çukur geçişi (merdiven: yükseklikler değişir; yuzen: aynı satır, uzun zincir)
function platZinciri(c, tur) {
  c.flat(3);
  const k = tur === 'yuzen' ? c.ri(4, 6) : c.ri(3, 4);
  const yG = c.gap(2, -2);
  let xa = c.x;
  for (let i = 0; i < k; i++) {
    const w = tur === 'yuzen' ? c.ri(2, 3) : 3;
    const gp = i === 0 ? 1 + (c.d > 0.5 ? 1 : 0) : Math.min(yG, 3);
    c.x += gp;
    let row = c.h;
    if (tur === 'merdiven') row = c.h - 1 - (i % 2 === 0 ? 0 : c.ri(1, 2));
    else row = c.h - (c.chance(0.25) ? 1 : 0);
    for (let q = 0; q < w; q++) c.set(c.x + q, row, '=');
    c.goldLine(c.x, c.x + w - 1, row - 1);
    if (c.d > 0.5 && tur === 'merdiven' && c.chance(0.25 * c.dens())) c.enemy('b', c.x + 1, row - 3);
    c.x += w;
  }
  c.goldArc(xa - 1, c.x, c.h - 2, 2);
  c.x += 1 + (c.d > 0.5 ? 1 : 0);
  c.flat(3);
}
kalip('merdiven', { w: [1.5, 3, 1.5, 1.5, 2, 2], min: 7, chase: 1 }, c => platZinciri(c, 'merdiven'));
kalip('yuzenAdalar', { w: [1.5, 3, 1, 1.5, 2, 2], min: 8, chase: 1 }, c => platZinciri(c, 'yuzen'));

// ---------------- Düşmanlar ----------------
kalip('tirtilDuzlugu', { w: [4, 1.5, 1.5, 1.5, 1.5, 2], min: 6, chase: 1 }, c => {
  c.flat(3);
  const n = c.ri(13, 18), s = c.flat(n);
  const k = Math.max(1, Math.min(4, Math.round(lerp(2, 4, c.d) * c.dens())));
  let px = s + 3;
  for (let i = 0; i < k && px < s + n - 3; i++) { c.enemy('g', px, c.h - 1, true); c.goldArc(px - 2, px + 2, c.h - 2, 2); px += c.ri(5, 6); }
  c.goldLine(s + n - 4, s + n - 1, c.h - 1);
});

kalip('tirtilTepe', { w: [3, 1, 1, 1, 1, 1.5], min: 6, chase: 1, ok: c => c.h >= c.A.zemin.min + 2 }, c => {
  c.flat(3);
  c.h -= 2; c.flat(2);
  const n = c.ri(8, 10), s = c.flat(n);
  const k = Math.max(1, Math.round(lerp(1, 2, c.d) * c.dens()));
  for (let i = 0; i < k; i++) c.enemy('g', s + 2 + i * 4, c.h - 1, true);
  c.goldLine(s, s + n - 1, c.h - 3);
  c.h += 2; c.flat(3);
});

kalip('tirtilCukur', { w: [3, 1.5, 1.5, 1.5, 1.5, 2], min: 6, chase: 1 }, c => {
  c.flat(3);
  const s = c.flat(c.ri(6, 7)); c.enemy('g', s + 2, c.h - 1, true);
  const g = c.gap(2, -1), xa = c.x; c.x += g;
  c.goldArc(xa - 1, xa + g, c.h - 2, 2);
  const s2 = c.flat(c.ri(6, 7)); if (c.chance(0.7 + 0.3 * c.d)) c.enemy('g', s2 + 3, c.h - 1, true);
  c.flat(2);
});

kalip('ariKoridoru', { w: [1.5, 4, 2, 1.5, 1.5, 2], min: 6, chase: 1 }, c => {
  c.flat(3);
  const n = c.ri(14, 19), s = c.flat(n);
  const k = Math.max(1, Math.min(3, Math.round(lerp(1, 3, c.d) * c.dens())));
  for (let i = 0; i < k; i++) { c.enemy('b', s + 3 + i * 6, c.h - (c.d > 0.5 ? 3 : 4)); }
  c.goldLine(s + 1, s + n - 2, c.h - 1);
  if (c.chance(0.3)) c.enemy('g', s + n - 3, c.h - 1, true);
});

kalip('ariCukur', { w: [1, 3.5, 1.5, 1.5, 1.5, 2], min: 9, chase: 1 }, c => {
  c.flat(3);
  const g = c.gap(3, -1), xa = c.x; c.x += g;
  c.enemy('b', xa + Math.floor(g / 2), c.h - (c.d > 0.5 ? 3 : 5));
  c.goldArc(xa - 1, xa + g, c.h - 2, 2);
  c.flat(4);
});

kalip('sinekKoridoru', { w: [0.5, 1.5, 3.5, 1.5, 1.5, 2], min: 9, chase: 1, ok: c => c.h >= 9 }, c => {
  c.flat(3);
  const n = c.ri(13, 17), s = c.flat(n);
  const k = Math.max(1, Math.min(3, Math.round(lerp(1, 3, c.d) * c.dens())));
  for (let i = 0; i < k; i++) c.enemy('f', s + 3 + i * 5, c.h - 5);
  c.goldLine(s, s + n - 1, c.h - 1);
});

kalip('sinekCukuru', { w: [0.5, 1, 3.5, 1.5, 1.5, 2], min: 11, chase: 1, ok: c => c.h >= 9 }, c => {
  c.flat(3);
  const g1 = c.gap(3, -1), xa = c.x; c.x += g1;
  const is = c.flat(2);
  const g2 = c.gap(3, -1), xb = c.x; c.x += g2;
  c.enemy('f', xa + 1, c.h - 5); if (c.d > 0.45) c.enemy('f', xb + 1, c.h - 5);
  c.goldArc(xa - 1, is + 2, c.h - 2, 2); c.goldArc(is + 1, xb + g2, c.h - 2, 2);
  c.flat(4);
});

// ---------------- Tehlikeler ----------------
kalip('dikenTarlasi', { w: [0.7, 1, 1.5, 1.5, 4, 2.5], min: 10, chase: 1 }, c => {
  c.flat(3);
  const n = c.ri(15, 21), s = c.flat(n);
  const k = Math.max(2, Math.round(lerp(2, 5, c.d) * c.dens()));
  let px = s + 3;
  for (let i = 0; i < k && px + 4 < s + n; i++) {
    const w = c.ri(1, 1 + Math.min(3, Math.floor(c.d * 4)));
    for (let q = 0; q < w; q++) c.set(px + q, c.h - 1, '^');
    c.goldArc(px - 1, px + w, c.h - 2, 2);
    px += w + c.ri(3, 4);
  }
});

kalip('kutuDuvari', { w: [0.8, 1, 4, 1, 1, 2], min: 7, chase: 0 }, c => {
  c.flat(3);
  const n = c.ri(10, 13), s = c.flat(n);
  const H = c.ri(3, 4 + (c.d > 0.6 ? 1 : 0)), th = c.ri(1, 2), wx = s + 4;
  for (let q = 0; q < th; q++) for (let r = 1; r <= H; r++) c.set(wx + q, c.h - r, 'x');
  c.goldLine(wx + th, wx + th + 3, c.h - 1);
  c.goldLine(wx, wx + th - 1, c.h - H - 1);
  if (c.d > 0.4 && c.chance(0.7 * c.dens())) c.enemy('g', wx + th + 2, c.h - 1, true);
  c.goldLine(s, s + 2, c.h - 1);
});

kalip('kutuPiramit', { w: [0.5, 1, 3, 1, 1, 1.5], min: 10, chase: 1 }, c => {
  c.flat(3);
  const s = c.flat(9);
  [1, 2, 3, 2, 1].forEach((hh, i) => { for (let r = 1; r <= hh; r++) c.set(s + 2 + i, c.h - r, 'x'); });
  c.goldLine(s + 3, s + 5, c.h - 5);
  c.goldLine(s + 7, s + 8, c.h - 1);
});

kalip('kutuSirasi', { w: [1, 1, 3, 1, 1, 1.5], min: 8, chase: 1 }, c => {
  c.flat(3);
  const n = c.ri(11, 14), s = c.flat(n);
  let px = s + 2;
  for (let i = 0; i < 3 && px < s + n - 2; i++) { c.set(px, c.h - 1, 'x'); if (c.d > 0.5 && c.chance(0.5)) c.set(px, c.h - 2, 'x'); c.goldLine(px - 1, px + 1, c.h - 3); px += c.ri(3, 4); }
  if (c.chance(0.6 * c.dens())) c.enemy('g', s + n - 4, c.h - 1, true);
});

// ---------------- Mekanizmalar ----------------
kalip('moverYatay', { w: [0.5, 4, 1, 2.5, 1.5, 2], min: 8, chase: 0 }, c => {
  c.flat(3);
  const pw = c.ri(8, 11), xa = c.x; c.x += pw;
  c.obj({ type: 'mover', x: xa, y: c.h, w: 3, path: [[xa, c.h], [xa + pw - 3, c.h]], speed: c.ri(36, 52) });
  c.goldArc(xa - 1, xa + pw, c.h - 2, 2);
  c.ekSn += 3;
  c.flat(3);
});

kalip('moverDikey', { w: [0.3, 3, 0.7, 2, 1, 2], min: 12, chase: 0, ok: c => c.h - 3 >= c.A.zemin.min && c.h <= 14 }, c => {
  c.flat(3);
  const xa = c.x, h = c.h; c.x += 5;
  c.obj({ type: 'mover', x: xa + 1, y: h + 1, w: 3, path: [[xa + 1, h + 1], [xa + 1, h - 3]], speed: c.ri(30, 36) });
  c.goldLine(xa + 1, xa + 3, h - 3);
  c.goldLine(xa + 1, xa + 3, h - 1);
  c.h = h - 3; c.ekSn += 4;
  c.flat(4);
});

kalip('butonKapi', { w: [0.3, 0.5, 0.5, 9, 1, 3], min: 14, chase: 0 }, c => {
  c.flat(3);
  const s = c.flat(4), bx = s + 2, id = 'b' + (++c.butonNo);
  const nEng = c.d > 0.55 ? 2 : 1;
  let nObst = 0;
  for (let i = 0; i < nEng; i++) {
    c.flat(c.ri(4, 5));
    const t = c.pick(['cukur', 'cukur', 'tirtil', 'diken']);
    if (t === 'cukur') { const g = c.gap(2, -1), xa = c.x; c.x += g; c.goldArc(xa - 1, xa + g, c.h - 2, 2); nObst++; }
    else if (t === 'tirtil') { const q = c.flat(6); c.enemy('g', q + 3, c.h - 1, true); nObst++; }
    else { const q = c.flat(7); const w = c.ri(2, 3); for (let k = 0; k < w; k++) c.set(q + 3 + k, c.h - 1, '^'); c.goldArc(q + 2, q + 3 + w, c.h - 2, 2); nObst++; }
  }
  c.flat(3);
  const dx = c.x;
  c.goldLine(dx - 3, dx - 1, c.h - 1);
  c.flat(5);
  const D = dx - bx;
  let dur = (D * 16 / c.A.fizik.kosu) * 1000 * (1 + c.A.sure.butonPay) + nObst * 500 + 1200;
  dur = Math.max(3500, Math.round(dur / 500) * 500);
  c.obj({ type: 'button', x: bx, y: c.h - 1, id, durationMs: dur });
  c.obj({ type: 'door', x: dx, y: c.h - 6, h: 6, button: id });
  c.ekSn += 5;
});

kalip('fallerZinciri', { w: [0.2, 0.5, 0.5, 1.5, 4, 3], min: 26, chase: 1 }, c => {
  c.flat(3);
  const k = c.ri(3, 4 + (c.d > 0.6 ? 1 : 0)), gp = c.ri(2, 3);
  const xa = c.x;
  c.x += 1;
  let row = c.h;
  for (let i = 0; i < k; i++) {
    c.obj({ type: 'faller', x: c.x, y: row, w: 2 });
    c.goldLine(c.x, c.x + 1, row - 1);
    c.x += 2 + (i < k - 1 ? gp : 0);
    if (c.d > 0.5 && c.chance(0.4)) row = Math.max(c.h - 1, Math.min(c.h, row + c.pick([-1, 1])));
  }
  c.x += 1;
  c.goldArc(xa - 1, c.x, c.h - 2, 2);
  c.flat(3);
});

kalip('yayKulesi', { w: [0.2, 0.3, 0.5, 0.7, 4, 3], min: 30, chase: 1, ok: c => c.h >= 9 }, c => {
  c.flat(3);
  const s = c.flat(10);
  c.set(s + 3, c.h - 1, 's');
  for (let q = 0; q < 3; q++) for (let r = 1; r <= 6; r++) c.set(s + 4 + q, c.h - r, '#');
  c.goldLine(s + 4, s + 6, c.h - 7);
  c.goldArc(s + 3, s + 5, c.h - 3, 3);
  c.goldLine(s + 8, s + 9, c.h - 1);
});

// ---------------- Dinlenme / kontrol ----------------
kalip('dinlenme', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1 }, c => {
  c.flat(2);
  const n = c.ri(8, 10), s = c.flat(n);
  const t = c.ri(0, 2);
  if (t === 0) { c.goldArc(s + 1, s + 5, c.h - 1, 3); c.goldArc(s + 6, s + n - 2, c.h - 1, 3); }
  else if (t === 1) { for (let r = 0; r < 3; r++) c.goldLine(s + 2 + r, s + n - 3 - r, c.h - 1 - r); }
  else { c.goldLine(s + 1, s + n - 2, c.h - 1); c.goldLine(s + 3, s + n - 4, c.h - 3); }
  if (c.chance(c.heartP)) c.put(s + Math.floor(n / 2), c.h - 3, 'h');
  c.ekSn += 0;
});

kalip('kontrol', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1 }, c => {
  c.flat(2);
  const s = c.flat(7);
  c.set(s + 3, c.h - 1, 'K');
  c.goldLine(s + 1, s + 2, c.h - 1); c.goldLine(s + 4, s + 6, c.h - 1);
});

// ---------------- Elmas kalıpları (her seviyede tam 3) ----------------
kalip('elmasKolay', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1 }, c => {
  c.flat(3);
  const s = c.flat(8);
  c.goldArc(s + 1, s + 6, c.h - 2, 1);
  c.set(s + 4, c.h - 3, 'd');
  c.goldLine(s + 3, s + 5, c.h - 1);
});

kalip('elmasBecerili', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1, ok: c => c.h >= 9 }, c => {
  c.flat(3);
  const s = c.flat(10);
  if (c.d > 0.3 && c.h >= 10) {
    for (let q = 0; q < 3; q++) c.set(s + 1 + q, c.h - 3, '=');
    for (let q = 0; q < 3; q++) c.set(s + 5 + q, c.h - 6, '=');
    c.set(s + 6, c.h - 7, 'd');
    c.goldLine(s + 1, s + 3, c.h - 4);
  } else {
    for (let q = 0; q < 3; q++) c.set(s + 3 + q, c.h - 4, '=');
    c.set(s + 4, c.h - 5, 'd');
  }
  c.goldLine(s, s + 9, c.h - 1);
  if (c.d > 0.6 && c.chance(0.6 * c.dens())) c.enemy('b', s + 8, c.h - 4);
});

kalip('elmasGizliYay', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1, ok: c => c.h >= 9 }, c => {
  c.flat(3);
  const s = c.flat(9);
  c.set(s + 3, c.h - 1, 's');
  for (let q = 0; q < 3; q++) c.set(s + 4 + q, c.h - 6, '=');
  c.set(s + 5, c.h - 7, 'd');
  c.goldLine(s + 4, s + 6, c.h - 8);
  c.goldLine(s + 6, s + 8, c.h - 1);
});

kalip('elmasGizliCukur', { w: [0, 0, 0, 0, 0, 0], min: 1, chase: 1, ozel: 1, ok: c => c.h <= 13 }, c => {
  c.flat(3);
  const xa = c.x; c.x += 5;
  c.set(xa + 2, c.h + 2, '#'); for (let r = c.h + 3; r < 17; r++) c.set(xa + 2, r, '#');
  c.set(xa + 2, c.h + 1, 'd');
  c.goldArc(xa - 1, xa + 5, c.h - 2, 3);
  c.flat(4);
});

export const KALIP = Object.fromEntries(KALIPLAR.map(k => [k.ad, k]));
