// Anahtarla açılan sandıklar.
import { getSave, writeSave } from './save.js';
import { agirlikliSec } from './ortak.js';
import { odulUygula } from './ekonomi.js';
import { SKINLER, parcaEkle } from './magaza.js';

export const ANAHTAR_ARALIGI = 3;
export const anahtarSayisi = () => getSave().keys;
export const sonrakiAnahtar = () => ANAHTAR_ARALIGI - getSave().chest.progress; // kaç bölüm kaldı

const TABLO = [
  { w: 46, tur: 'coins' }, { w: 22, tur: 'gems' }, { w: 32, tur: 'parca' },
];
export function sandikAc(rng = Math.random) {
  const s = getSave();
  if (s.keys < 1) return null;
  s.keys--;
  s.stats.chestsOpened++;
  const kilitli = SKINLER.filter((k) => !s.skins.includes(k.id) && k.nadirlik !== 'efsane');
  let t = agirlikliSec(TABLO, rng).tur;
  if (t === 'parca' && !kilitli.length) t = 'coins';
  let sonuc;
  if (t === 'coins') sonuc = { tur: 'coins', n: 40 + Math.floor(rng() * 9) * 20 };
  else if (t === 'gems') sonuc = { tur: 'gems', n: 1 + Math.floor(rng() * 3) };
  else {
    const k = kilitli[Math.floor(rng() * kilitli.length)];
    const r = parcaEkle(k.id, 1);
    sonuc = { tur: 'parca', skin: k.id, n: 1, parca: r.parca, gerek: r.gerek, acildi: r.acildi };
  }
  if (sonuc.tur === 'coins') odulUygula({ coins: sonuc.n });
  if (sonuc.tur === 'gems') odulUygula({ gems: sonuc.n });
  writeSave();
  return sonuc;
}
