// Takma ad kuralları (docs/YEREL-KOPRU.md §2) ve profil istatistikleri. Phaser'sız.
import { getSave, writeSave } from './save.js';
import { SADE } from '../config.js';

export function adDogrula(ham) {
  const ad = String(ham ?? '').trim();
  if (ad.length < 3) return { ok: false, hata: 'Ad en az 3 karakter olmalı.' };
  if (ad.length > 16) return { ok: false, hata: 'Ad en fazla 16 karakter olabilir.' };
  if (!/^[\p{L}\p{N}_]+$/u.test(ad)) return { ok: false, hata: 'Yalnızca harf, rakam ve _ kullanabilirsin.' };
  return { ok: true, ad };
}
export const rastgeleAd = () => 'Oyuncu' + String(Math.floor(Math.random() * 10000)).padStart(4, '0');
export const adAl = () => getSave().profil.ad || '';
export function adKoy(ad, soruldu = true) { const p = getSave().profil; p.ad = ad; if (soruldu) p.adSoruldu = true; writeSave(); }

// İlk açılışta değil, 2. bölüm bitişinde (daha az engelleyici) sorulur; bir kez.
export const adSorulmali = () => { if (SADE) return false; const s = getSave(); return !s.profil.adSoruldu && s.stats.levelsDone >= 2; };

export function toplamYildiz() {
  let n = 0;
  for (const l of Object.values(getSave().levels)) n += (l.gems || []).length;
  return n;
}
export function istatistikler() {
  const s = getSave();
  let enIleri = 0;
  for (const id of Object.keys(s.levels)) if (s.levels[id].done) enIleri = Math.max(enIleri, +id);
  return {
    enIleri, yildiz: toplamYildiz(), altin: s.stats.coin, olum: s.stats.death, sureMs: s.stats.playMs,
    basarim: Object.values(s.ach).filter((a) => a.done).length,
  };
}
export const sureMetni = (ms) => { const dk = Math.floor(ms / 60000); const sa = Math.floor(dk / 60); return sa ? `${sa} sa ${dk % 60} dk` : `${dk} dk`; };
