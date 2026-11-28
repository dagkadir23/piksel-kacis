// Reklam kuralları: ödüllü günlük sınırlar, geçiş reklamı sıklığı, reklamsız sahibi. Phaser'sız mantık.
import { getSave, writeSave, enIleriBitirilen } from './save.js';
import { gunAnahtari, toast } from './ortak.js';
import { reklamOdullu, hataMetni } from '../platform/yerel.js';
import { SADE } from '../config.js';
// Sade sürümde reklam yoktur: tüm reklam düğmeleri gizlenir (hak() hep 0), geçiş reklamı çıkmaz.
export const REKLAM_VAR = !SADE;

export const GUNLUK_LIMIT = 12;                     // günde toplam ödüllü reklam
export const OZEL_LIMIT = { elmas: 3, cark: 1, anahtar: 2 }; // tür bazlı günlük sınır (diğerleri yalnızca genel sınıra tabi)
export const ELMAS_ODUL = 5;
export const GECIS = { baslangicBolum: 6, aralik: 3, minMs: 90000 };

const bugun = () => {
  const r = getSave().reklam, g = gunAnahtari();
  if (r.gun !== g) Object.assign(r, { gun: g, odullu: 0, elmas: 0, cark: 0, anahtar: 0 });
  return r;
};
export const reklamsizMi = () => getSave().satin.kalici.includes('reklamsiz');
// Bu türden bugün kaç ödüllü teklif daha sunulabilir
export function hak(tur) {
  if (SADE) return 0;
  const r = bugun();
  const genel = GUNLUK_LIMIT - r.odullu;
  const ozel = OZEL_LIMIT[tur] === undefined ? genel : OZEL_LIMIT[tur] - r[tur];
  return Math.max(0, Math.min(genel, ozel));
}
export function hakKullan(tur) {
  const r = bugun();
  r.odullu++;
  if (OZEL_LIMIT[tur] !== undefined) r[tur]++;
  writeSave();
}
// Ödüllü teklif: reklamsız sahibi reklam izlemeden hakkını kullanıp true alır; diğerleri reklamı izler.
// Çözülür: true (ödül verilebilir) | false (iptal/hata; kullanıcıya toast gösterilmiş olur).
export async function odulluIste(tur) {
  if (SADE) return false;
  if (hak(tur) <= 0) { toast('Bugünlük ödüllü reklam hakkın doldu. Yarın tekrar gel!', 'icon-gift'); return false; }
  if (reklamsizMi()) { hakKullan(tur); return true; }
  try {
    const r = await reklamOdullu();
    if (!r.odul) { toast('Reklam sonuna kadar izlenmedi, ödül verilmedi.', 'icon-gift'); return false; }
    hakKullan(tur);
    return true;
  } catch (e) { toast(hataMetni(e.kod), 'icon-gift'); return false; }
}

// ---- geçiş reklamı ----
const sayilan = new WeakSet();
// Her bölüm bitişi/başarısızlığında bir kez çağrılır (aynı yük iki kez sayılmaz).
export function gecisSay(yuk) {
  if (yuk && sayilan.has(yuk)) return;
  if (yuk) sayilan.add(yuk);
  getSave().reklam.gecisSayac++;
  writeSave();
}
export function gecisGerek(simdiMs = Date.now()) {
  if (SADE) return false;
  if (reklamsizMi()) return false;
  if (enIleriBitirilen() < GECIS.baslangicBolum) return false;
  const r = getSave().reklam;
  if (r.gecisSayac % GECIS.aralik !== 0) return false;
  return simdiMs - (r.sonGecis || 0) >= GECIS.minMs;
}
export function gecisGosterildi(simdiMs = Date.now()) { getSave().reklam.sonGecis = simdiMs; writeSave(); }
