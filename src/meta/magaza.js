// Skin mağazası. Oyun `player-${skin}` dokusunu kullanır.
import { getSave, writeSave } from './save.js';
import { harca } from './ekonomi.js';
import { toast, simdi, hash, haftaAnahtari } from './ortak.js';

export const PARCA_GEREK = 4;
// Nadirlik: sira (altın), nadir (elmas), efsane (yalnızca karakter_paketi ya da çok yüksek elmas). Yalnızca görünüş.
export const NADIRLIK = { sira: 'Sıradan', nadir: 'Nadir', efsane: 'Efsane' };
export const SKINLER = [
  { id: 'blue', ad: 'Mavi', nadirlik: 'sira', fiyat: {} },
  { id: 'green', ad: 'Yeşil', nadirlik: 'sira', fiyat: { coins: 200 } },
  { id: 'red', ad: 'Kırmızı', nadirlik: 'sira', fiyat: { coins: 450 } },
  { id: 'yellow', ad: 'Sarı', nadirlik: 'sira', fiyat: { coins: 800 } },
  { id: 'tilki', ad: 'Tilki', nadirlik: 'sira', fiyat: { coins: 1200 } },
  { id: 'kedi', ad: 'Kedi', nadirlik: 'sira', fiyat: { coins: 1500 } },
  { id: 'kurbaga', ad: 'Kurbağa', nadirlik: 'sira', fiyat: { coins: 1800 } },
  { id: 'purple', ad: 'Mor', nadirlik: 'nadir', fiyat: { gems: 25 } },
  { id: 'robot', ad: 'Robot', nadirlik: 'nadir', fiyat: { gems: 60 } },
  { id: 'ninja', ad: 'Ninja', nadirlik: 'nadir', fiyat: { gems: 80 } },
  { id: 'astronot', ad: 'Astronot', nadirlik: 'nadir', fiyat: { gems: 100 } },
  { id: 'ejderha', ad: 'Ejderha', nadirlik: 'efsane', fiyat: { gems: 400 } },
  { id: 'sovalye', ad: 'Şövalye', nadirlik: 'efsane', fiyat: { gems: 500 } },
];
export const skinBul = (id) => SKINLER.find((k) => k.id === id);

// Haftalık "Günün teklifi": haftaya göre sabit bir karakter %30 indirimli (oyun içi para fiyatında).
export const TEKLIF_INDIRIM = 0.3;
export function gununTeklifi(d = simdi()) {
  const adaylar = SKINLER.filter((k) => k.id !== 'blue');
  const k = adaylar[hash(haftaAnahtari(d)) % adaylar.length];
  return sahip(k.id) ? null : k.id;
}
export function fiyatOf(k, d) {
  const f = { ...k.fiyat };
  if (gununTeklifi(d) === k.id) for (const t of Object.keys(f)) f[t] = Math.round(f[t] * (1 - TEKLIF_INDIRIM));
  return f;
}
export const sahip = (id) => getSave().skins.includes(id);
export function satinAl(id) {
  const k = SKINLER.find((x) => x.id === id);
  const s = getSave();
  if (!k || sahip(id)) return { ok: false, neden: 'sahip' };
  const f = fiyatOf(k);
  if ((f.coins || 0) > s.coins || (f.gems || 0) > s.gems) return { ok: false, neden: 'yetersiz' };
  if (f.coins) harca('coins', f.coins);
  if (f.gems) harca('gems', f.gems);
  s.skins.push(id);
  s.skin = id; // satın alınca otomatik giy
  writeSave();
  return { ok: true };
}
export function sec(id) {
  if (!sahip(id)) return false;
  getSave().skin = id;
  writeSave();
  return true;
}
export function parcaEkle(id, n = 1) {
  const s = getSave();
  const p = (s.skinShards[id] || 0) + n;
  s.skinShards[id] = Math.min(PARCA_GEREK, p);
  let acildi = false;
  if (p >= PARCA_GEREK && !sahip(id)) { s.skins.push(id); acildi = true; toast(`Yeni skin açıldı: ${SKINLER.find((k) => k.id === id)?.ad}`, 'icon-shop'); }
  writeSave();
  return { parca: Math.min(PARCA_GEREK, p), gerek: PARCA_GEREK, acildi };
}
