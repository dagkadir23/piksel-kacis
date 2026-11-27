// Phaser'sız küçük yardımcılar: olay yayıcı, zaman kaynağı, tohumlu rastgele.
const dinleyiciler = {};
export const ev = {
  on(ad, fn) { (dinleyiciler[ad] ||= []).push(fn); },
  emit(ad, yuk) { for (const fn of dinleyiciler[ad] || []) { try { fn(yuk); } catch (e) { console.error(e); } } },
};
export const toast = (text, icon) => ev.emit('toast', { text, icon });

let simdiFn = () => new Date();
export const simdi = () => simdiFn();
export const zamanKur = (fn) => { simdiFn = fn || (() => new Date()); };

const p2 = (n) => String(n).padStart(2, '0');
export const gunAnahtari = (d = simdi()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export function haftaAnahtari(d = simdi()) { // haftanın pazartesisi
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return gunAnahtari(x);
}
export function dunAnahtari(d = simdi()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  return gunAnahtari(x);
}
export function geceyarisinaKalanMs(d = simdi()) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return s - d;
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function tohumlu(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function agirlikliSec(liste, rng = Math.random) {
  const top = liste.reduce((s, x) => s + x.w, 0);
  let r = rng() * top;
  for (const x of liste) { r -= x.w; if (r < 0) return x; }
  return liste[liste.length - 1];
}
