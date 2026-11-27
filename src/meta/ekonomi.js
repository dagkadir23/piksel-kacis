// Altın/elmas/anahtar ve bölüm sonu ödülü. Saf mantık.
import { getSave, writeSave } from './save.js';

export const ODUL = { bitirme: 20, ilkKez: 50, elmasBasina: 15, hasarsiz: 25, anahtarAraligi: 3 };

export function ekle(tur, n) { // tur: coins|gems|keys
  const s = getSave();
  s[tur] = Math.max(0, (s[tur] || 0) + n);
  writeSave();
}
export const altinEkle = (n) => ekle('coins', n);
export function harca(tur, n) {
  const s = getSave();
  if ((s[tur] || 0) < n) return false;
  s[tur] -= n;
  if (tur === 'coins') s.stats.coinsSpent += n;
  writeSave();
  return true;
}
export const odulUygula = (o) => { // { coins, gems, keys }
  const s = getSave();
  for (const t of ['coins', 'gems', 'keys']) if (o?.[t]) s[t] = Math.max(0, (s[t] || 0) + o[t]);
  writeSave();
};
export function odulMetni(o) {
  const p = [];
  if (o.coins) p.push(`${o.coins} altın`);
  if (o.gems) p.push(`${o.gems} elmas`);
  if (o.keys) p.push(`${o.keys} anahtar`);
  return p.join(' + ');
}

// Saf hesap: kayda dokunmaz.
export function odulHesapla(p, onceki) {
  const eski = onceki?.gems || [];
  const yeniElmaslar = (p.gems || []).filter((g, i, a) => !eski.includes(g) && a.indexOf(g) === i);
  const ilk = !onceki?.done;
  const d = {
    toplanan: Math.max(0, p.coins || 0),
    bitirme: ODUL.bitirme,
    ilkKez: ilk ? ODUL.ilkKez : 0,
    elmas: yeniElmaslar.length * ODUL.elmasBasina,
    hasarsiz: (p.damageTaken || 0) === 0 ? ODUL.hasarsiz : 0,
  };
  d.toplam = d.toplanan + d.bitirme + d.ilkKez + d.elmas + d.hasarsiz;
  return { detay: d, yeniElmaslar, ilk };
}

const sonuclar = new WeakMap();
// Bölüm bitince bir kez uygular (aynı yük ikinci kez sayılmaz). Özet döner.
export function bolumBitti(p) {
  if (sonuclar.has(p)) return sonuclar.get(p);
  const s = getSave();
  const id = p.levelId;
  const onceki = s.levels[id];
  const { detay, yeniElmaslar, ilk } = odulHesapla(p, onceki);
  const kayit = onceki || { done: false, gems: [], bestMs: 0, bestCoins: 0 };
  const eskiBest = kayit.bestMs || 0;
  const yeniRekor = !!p.timeMs && (!eskiBest || p.timeMs < eskiBest);
  kayit.done = true;
  kayit.gems = [...new Set([...(kayit.gems || []), ...yeniElmaslar])].sort();
  if (yeniRekor) kayit.bestMs = p.timeMs;
  kayit.bestCoins = Math.max(kayit.bestCoins || 0, p.coins || 0);
  s.levels[id] = kayit;
  s.coins += detay.toplam;
  s.gems += yeniElmaslar.length;
  s.stats.levelsDone++;
  s.stats.playMs += p.timeMs || 0;
  if (ilk) s.stats.firstClears++;
  if ((p.damageTaken || 0) === 0) s.stats.noDamage++;
  s.chest.progress++;
  let anahtar = 0;
  if (s.chest.progress >= ODUL.anahtarAraligi) { s.chest.progress = 0; anahtar = 1; s.keys++; }
  const ozet = { levelId: id, ...detay, yeniElmas: yeniElmaslar.length, yeniElmaslar, anahtar, yeniRekor, ilk, timeMs: p.timeMs || 0, gemsToplam: kayit.gems.length };
  sonuclar.set(p, ozet);
  writeSave();
  return ozet;
}
