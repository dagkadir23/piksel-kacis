// 7 günlük giriş takvimi + günlük şans çarkı.
import { getSave, writeSave } from './save.js';
import { gunAnahtari, dunAnahtari, agirlikliSec } from './ortak.js';
import { odulUygula } from './ekonomi.js';

export const TAKVIM = [
  { coins: 50 }, { coins: 80 }, { keys: 1 }, { coins: 120 }, { gems: 2 }, { coins: 200 },
  { coins: 300, gems: 5, keys: 1, buyuk: true },
];

// Bugünün durumu: { alinabilir, idx (bugün alınacak/alınan gün 0..6), seri }
export function takvimDurum() {
  const d = getSave().daily;
  const bugun = gunAnahtari();
  if (d.lastClaim === bugun) return { alinabilir: false, idx: ((d.streak - 1) % 7 + 7) % 7, seri: d.streak, alindi: true };
  const devam = d.lastClaim === dunAnahtari();
  const seri = devam ? d.streak : 0;
  return { alinabilir: true, idx: seri % 7, seri, alindi: false, bozuldu: !devam && d.streak > 0 };
}
export function takvimAl() {
  const t = takvimDurum();
  if (!t.alinabilir) return null;
  const s = getSave();
  const odul = TAKVIM[t.idx];
  s.daily.streak = t.seri + 1;
  s.daily.lastClaim = gunAnahtari();
  s.stats.dailyClaims++;
  odulUygula(odul);
  writeSave();
  return { odul, idx: t.idx };
}

export const CARK = [
  { w: 28, coins: 30 }, { w: 22, coins: 60 }, { w: 14, coins: 100 }, { w: 4, coins: 300 },
  { w: 12, gems: 1 }, { w: 5, gems: 3 }, { w: 9, keys: 1 }, { w: 6, coins: 150 },
];
export const carkHazir = () => getSave().daily.lastSpin !== gunAnahtari() || getSave().daily.ekCark > 0;
// Ödüllü reklamla kazanılan ek çevirme
export function carkEkHakVer() { getSave().daily.ekCark++; writeSave(); }
export function carkCevir(rng = Math.random) {
  if (!carkHazir()) return null;
  const s = getSave();
  const dilim = agirlikliSec(CARK, rng);
  if (s.daily.lastSpin === gunAnahtari()) s.daily.ekCark--; else s.daily.lastSpin = gunAnahtari();
  s.stats.spins++;
  odulUygula(dilim);
  writeSave();
  return { dilim, idx: CARK.indexOf(dilim) };
}
export const gunlukBildirim = () => takvimDurum().alinabilir || carkHazir();
