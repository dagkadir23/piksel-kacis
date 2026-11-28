// Hayalet kaydı / oynatma mantığı (Phaser'sız; docs/ARKADAS-HAYALET.md).
// İkili biçim (base64 öncesi): [örnek sayısı uint16 LE] + örnekler. Başlık bağlayıcıdır: sunucu sureMs ≈ n × 33,3 ms (±%10) doğrular.
// Örnek: 1 bayt bayrak (bit0-3 animasyon karesi, bit4 yön=sola, bit5 büyük) + (int8 dx, int8 dy) ya da büyük ise (int16 x, int16 y).
// İlk örnek ve ani sıçramalar (yeniden doğuş, Devam Et) büyük biçimdedir; tipik örnek 3 bayt → 3 dk ≈ 16 KB.
import { getSave, writeSave } from './save.js';

export const ORNEK_MS = 1000 / 30;   // her 2 fizik adımı (60 Hz / 2)
export const MAX_ORNEK = 12000;       // ≤ 2 + 5×12000 = 60 002 bayt < 64 KB (≈ 6,7 dk)
export const RAKIP_ODUL = 25;         // arkadaşı bir bölümde ilk geçince altın
const KEY = 'pikselkacis.hayalet.v1';
const SAKLA_MAX = 30;                 // yerelde en fazla bu kadar bölümün hayaleti (en eskiler atılır)

// ---- kodlama ----
export class Kayit {
  constructor() { this.b = []; this.n = 0; this.px = 0; this.py = 0; this.tasti = false; }
  // Her ORNEK_MS'de bir çağrılır. x, y: dünya pikseli; kare: animasyon kare no; yon: -1 sol / 1 sağ
  ekle(x, y, kare, yon) {
    if (this.n >= MAX_ORNEK) { this.tasti = true; return; }
    x = Math.round(x); y = Math.round(y);
    const fl = (kare & 15) | (yon < 0 ? 16 : 0);
    const dx = x - this.px, dy = y - this.py;
    if (this.n === 0 || dx < -127 || dx > 127 || dy < -127 || dy > 127) {
      this.b.push(fl | 32, x & 255, (x >> 8) & 255, y & 255, (y >> 8) & 255);
    } else this.b.push(fl, dx & 255, dy & 255);
    this.px = x; this.py = y; this.n++;
  }
  // base64 dizgi (taşarsa ya da boşsa null)
  kodla() {
    if (this.tasti || this.n < 1) return null;
    const u = new Uint8Array(2 + this.b.length);
    u[0] = this.n & 255; u[1] = (this.n >> 8) & 255;
    u.set(this.b, 2);
    return b64(u);
  }
}
function b64(u) {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return btoa(s);
}

// ---- çözme ----
// { n, x:Int16Array, y:Int16Array, kare:Uint8Array, yon:Int8Array } ya da bozuksa null
export function coz(veri) {
  let u;
  try { const s = atob(veri); u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); } catch { return null; }
  if (u.length < 5) return null;
  const n = u[0] | (u[1] << 8);
  if (n < 1) return null;
  const x = new Int16Array(n), y = new Int16Array(n), kare = new Uint8Array(n), yon = new Int8Array(n);
  let p = 2, cx = 0, cy = 0;
  const i16 = (a) => ((u[a] | (u[a + 1] << 8)) << 16) >> 16;
  for (let i = 0; i < n; i++) {
    if (p >= u.length) return null;
    const fl = u[p++];
    if (fl & 32) { if (p + 4 > u.length) return null; cx = i16(p); cy = i16(p + 2); p += 4; }
    else { if (p + 2 > u.length) return null; cx += (u[p] << 24) >> 24; cy += (u[p + 1] << 24) >> 24; p += 2; }
    x[i] = cx; y[i] = cy; kare[i] = fl & 15; yon[i] = fl & 16 ? -1 : 1;
  }
  return { n, x, y, kare, yon, sureMs: n * ORNEK_MS };
}
// ms anındaki konum (örnekler arası ara değer; sıçramalarda ara değer yok). out: { x, y, kare, yon }
export function ornekAl(h, ms, out = {}) {
  const f = Math.max(0, ms) / ORNEK_MS;
  const i = Math.min(h.n - 1, Math.floor(f)), j = Math.min(h.n - 1, i + 1);
  const t = Math.min(1, f - i);
  const dx = h.x[j] - h.x[i], dy = h.y[j] - h.y[i];
  const yakin = Math.abs(dx) <= 40 && Math.abs(dy) <= 40;
  out.x = yakin ? h.x[i] + dx * t : h.x[i];
  out.y = yakin ? h.y[i] + dy * t : h.y[i];
  out.kare = h.kare[i]; out.yon = h.yon[i]; out.i = i;
  return out;
}
// Canlı fark: benim konumuma hayaletin EN YAKIN olduğu an, geçen süreyle karşılaştırılır.
// Pozitif = hayaletin gerisindeyim (daha yavaş). Arama penceresi ilerleyen bir imleçle sınırlıdır (maliyet + geri atlamayı önler).
export class FarkIzleyici {
  constructor(h) { this.h = h; this.i = 0; }
  fark(benimMs, x, y) {
    const h = this.h, a = Math.max(0, this.i - 20), b = Math.min(h.n - 1, this.i + 150);
    let en = a, enD = Infinity;
    for (let k = a; k <= b; k++) { const d = (h.x[k] - x) ** 2 + ((h.y[k] - y) ** 2) * 0.5; if (d < enD) { enD = d; en = k; } }
    this.i = en;
    return benimMs - en * ORNEK_MS;
  }
}

// ---- yerel saklama (kendi hayaletlerin; çevrimdışı çalışır) ----
// Bellek önbelleği: depo yüzlerce KB olabilir; her çağrıda JSON.parse etmek (LevelSelect, kuyruk boşaltma, bölüm sonu) yavaş telefonda takılma yaratıyordu.
let onbellek = null;
function oku() {
  if (onbellek) return onbellek;
  try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); onbellek = { k: j.k || {}, kuyruk: Array.isArray(j.kuyruk) ? j.kuyruk : [] }; } catch { onbellek = { k: {}, kuyruk: [] }; }
  return onbellek;
}
export const _hayaletOnbellekSil = () => { onbellek = null; };
function yaz(d) {
  onbellek = d;
  for (let i = 0; i < 6; i++) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch {
      const ids = Object.keys(d.k).sort((a, b) => d.k[a].ts - d.k[b].ts);
      if (ids.length <= 1) return false;
      delete d.k[ids[0]]; d.kuyruk = d.kuyruk.filter((b) => d.k[b]);
    }
  }
  return false;
}
export const yerelHayalet = (bolum) => oku().k[bolum] || null; // { ms, v, ts }
export function yerelKaydet(bolum, sureMs, veri) {
  const d = oku(), e = d.k[bolum];
  if (e && sureMs >= e.ms) return false;
  d.k[bolum] = { ms: Math.round(sureMs), v: veri, ts: Date.now() };
  const ids = Object.keys(d.k).sort((a, b) => d.k[a].ts - d.k[b].ts);
  while (ids.length > SAKLA_MAX) delete d.k[ids.shift()];
  d.kuyruk = d.kuyruk.filter((b) => d.k[b]);
  if (!d.kuyruk.includes(+bolum)) d.kuyruk.push(+bolum);
  return yaz(d);
}
export const sunucuKuyrugu = () => oku().kuyruk;
export function kuyrukCikar(bolum) { const d = oku(); d.kuyruk = d.kuyruk.filter((b) => b !== +bolum); yaz(d); }
export const yerelSayi = () => Object.keys(oku().k).length;

// Bölüm bitişinde çağrılır: kaydı kodlar, kişisel en iyiyse saklar. Çözülür: { kaydedildi, veri, sureMs } ya da null.
export function bitir(bolum, timeMs, kayit) {
  const veri = kayit?.kodla();
  if (!veri) return null;
  const sureMs = Math.round(timeMs);
  const k = yerelKaydet(bolum, sureMs, veri);
  return { kaydedildi: k, veri, sureMs };
}

// ---- rakip ödülü: bölüm × arkadaş başına bir kez ----
// farkMs = benimSure - rakipSure (negatif = geçtim). Çözülür: verilen altın (0 = yok).
export function rakipOdulu(bolum, oyuncuId, farkMs) {
  if (!oyuncuId || oyuncuId === 'ben' || !(farkMs < 0)) return 0;
  const s = getSave(), key = `${bolum}:${oyuncuId}`;
  if (s.arkadas.odul[key]) return 0;
  s.arkadas.odul[key] = 1;
  writeSave();
  return RAKIP_ODUL;
}
export const rakipOduluAlinmis = (bolum, oyuncuId) => !!getSave().arkadas.odul[`${bolum}:${oyuncuId}`];

// Süre farkı metni: "+1,8 sn" / "-0,6 sn" (Tiny5'te gerçek eksi işareti yok)
export const farkMetni = (ms) => `${ms > 0 ? '+' : ms < 0 ? '-' : ''}${(Math.abs(ms) / 1000).toFixed(1).replace('.', ',')} sn`;
export const sureVirgul = (ms) => `${(Math.abs(ms) / 1000).toFixed(1).replace('.', ',')} sn`;
