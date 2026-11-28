// Oyun olaylarını meta sistemlere dağıtır (Phaser'sız; bus bağlantısı index.js'te).
import { getSave, writeSave } from './save.js';
import { bolumBitti } from './ekonomi.js';
import { gorevStat, gorevBolum, ilerlemeSifirla } from './gorevler.js';
import { kontrol } from './basarim.js';
import { bolumRapor } from '../platform/sunucu.js';
import { SADE } from '../config.js';

const SAYAC = { coin: 'coin', gem: 'gem', kill: 'kill', jump: 'jump', shoot: 'shoot', stomp: 'stomp', button: 'button', death: 'death' };
export function onStat(s) {
  if (!s || !SAYAC[s.type]) return;
  getSave().stats[SAYAC[s.type]] += s.n || 1;
  gorevStat(s);
  // sık olaylarda diske sık yazma: kaba kontrol
  if (++yaz % 25 === 0) { writeSave(); kontrol(); }
}
let yaz = 0;
export function onStart() { ilerlemeSifirla(); }
const raporlar = new WeakMap();
// Bölüm raporunun sonucu (sıralama bilgisi); Result ekranı motive edici satır için bekler.
export const raporSonucu = (p) => raporlar.get(p) || null;
export function onComplete(p) {
  const ozet = bolumBitti(p);
  if (!SADE && !raporlar.has(p)) raporlar.set(p, bolumRapor(p.levelId, ozet.gemsToplam, p.timeMs || 0).catch(() => null));
  gorevBolum(p);
  kontrol();
  writeSave();
  return ozet;
}
export function onFail(p) { getSave().stats.playMs += p?.timeMs || 0; kontrol(); writeSave(); }
