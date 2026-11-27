// "Devam Et" (canlanma) kuralları: bölüm denemesi başına artan elmas fiyatı, reklam yalnızca 1 kez.
import { getSave } from './save.js';
import { harca } from './ekonomi.js';
import { hak } from './reklam.js';

export const DEVAM_FIYAT = [10, 20, 40];
export const DEVAM_SURE = 8; // sn geri sayım
export const devamFiyat = (kullanilan) => DEVAM_FIYAT[Math.min(Math.max(0, kullanilan), DEVAM_FIYAT.length - 1)];
// durum: { sayi: bu denemede kaç kez devam edildi, reklam: bu denemede reklam kullanıldı mı }
export function devamSecenekleri(durum) {
  return { fiyat: devamFiyat(durum.sayi), reklam: !durum.reklam && hak('devam') > 0 };
}
export const elmasYeter = (fiyat) => getSave().gems >= fiyat;
export const elmasOde = (fiyat) => harca('gems', fiyat);
