// Skin mağazası. Oyun `player-${skin}` dokusunu kullanır.
import { getSave, writeSave } from './save.js';
import { harca } from './ekonomi.js';
import { toast } from './ortak.js';

export const PARCA_GEREK = 4;
export const SKINLER = [
  { id: 'blue', ad: 'Mavi', fiyat: {} },
  { id: 'green', ad: 'Yeşil', fiyat: { coins: 200 } },
  { id: 'red', ad: 'Kırmızı', fiyat: { coins: 450 } },
  { id: 'yellow', ad: 'Sarı', fiyat: { coins: 800 } },
  { id: 'purple', ad: 'Mor', fiyat: { gems: 25 } },
];
export const sahip = (id) => getSave().skins.includes(id);
export function satinAl(id) {
  const k = SKINLER.find((x) => x.id === id);
  const s = getSave();
  if (!k || sahip(id)) return { ok: false, neden: 'sahip' };
  const f = k.fiyat;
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
