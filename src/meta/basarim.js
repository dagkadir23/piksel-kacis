// Başarımlar: kayıt/istatistiklerden hesaplanır; her biri ödül verir (alma düğmesiyle).
import { getSave, writeSave } from './save.js';
import { toast } from './ortak.js';
import { odulUygula } from './ekonomi.js';

let bolumSayisi = 150;
export const bolumSayisiKur = (n) => { bolumSayisi = Math.max(1, n); };
const dunya1 = () => Math.min(25, bolumSayisi);
const bitenler = (s) => Object.values(s.levels).filter((l) => l.done).length;
const elmasDunya1 = (s) => { let n = 0; for (let i = 1; i <= dunya1(); i++) n += s.levels[i]?.gems?.length || 0; return n; };
const bitenDunya1 = (s) => { let n = 0; for (let i = 1; i <= dunya1(); i++) if (s.levels[i]?.done) n++; return n; };

export const BASARIMLAR = [
  { id: 'ilk-bolum', ad: 'İlk Adım', acik: 'İlk bölümü bitir', hedef: 1, ilerleme: bitenler, odul: { coins: 30 } },
  { id: 'bolum-10', ad: 'Yola Koyuldun', acik: '10 bölüm bitir', hedef: 10, ilerleme: bitenler, odul: { coins: 100 } },
  { id: 'bolum-25', ad: 'Deneyimli', acik: '25 bölüm bitir', hedef: 25, ilerleme: bitenler, odul: { coins: 200, keys: 1 } },
  { id: 'bolum-50', ad: 'Yarı Yol', acik: '50 bölüm bitir', hedef: 50, ilerleme: bitenler, odul: { gems: 5 } },
  { id: 'bolum-100', ad: 'Usta Kaçak', acik: '100 bölüm bitir', hedef: 100, ilerleme: bitenler, odul: { gems: 10, keys: 2 } },
  { id: 'dunya-1', ad: 'Dünya 1 Bitti', acik: 'Dünya 1\'deki tüm bölümleri bitir', hedef: () => dunya1(), ilerleme: bitenDunya1, odul: { coins: 300, gems: 3 } },
  { id: 'elmas-dunya-1', ad: 'Elmas Avcısı', acik: 'Dünya 1\'deki tüm elmasları topla', hedef: () => dunya1() * 3, ilerleme: elmasDunya1, odul: { gems: 5, keys: 1 } },
  { id: 'elmas-20', ad: 'Parıltı', acik: '20 elmas biriktir', hedef: 20, ilerleme: (s) => Object.values(s.levels).reduce((a, l) => a + (l.gems?.length || 0), 0), odul: { coins: 150 } },
  { id: 'kill-100', ad: 'Canavar Avcısı', acik: '100 canavar öldür', hedef: 100, ilerleme: (s) => s.stats.kill, odul: { coins: 120 } },
  { id: 'kill-500', ad: 'Kıyamet', acik: '500 canavar öldür', hedef: 500, ilerleme: (s) => s.stats.kill, odul: { gems: 5 } },
  { id: 'stomp-50', ad: 'Ezici', acik: '50 canavarın üstüne zıpla', hedef: 50, ilerleme: (s) => s.stats.stomp, odul: { coins: 100 } },
  { id: 'ates-200', ad: 'Keskin Nişancı', acik: '200 kez ateş et', hedef: 200, ilerleme: (s) => s.stats.shoot, odul: { coins: 100 } },
  { id: 'altin-1000', ad: 'Altın Meraklısı', acik: '1.000 altın topla', hedef: 1000, ilerleme: (s) => s.stats.coin, odul: { coins: 150 } },
  { id: 'altin-10000', ad: 'Hazine Avcısı', acik: '10.000 altın topla', hedef: 10000, ilerleme: (s) => s.stats.coin, odul: { gems: 8, keys: 1 } },
  { id: 'ziplama-1000', ad: 'Zıpzıp', acik: '1.000 kez zıpla', hedef: 1000, ilerleme: (s) => s.stats.jump, odul: { coins: 120 } },
  { id: 'hasarsiz-10', ad: 'Dokunulmaz', acik: '10 bölümü hasarsız bitir', hedef: 10, ilerleme: (s) => s.stats.noDamage, odul: { gems: 3 } },
  { id: 'buton-25', ad: 'Düğme Düşkünü', acik: '25 butona bas', hedef: 25, ilerleme: (s) => s.stats.button, odul: { coins: 100 } },
  { id: 'seri-7', ad: 'Sadık Oyuncu', acik: '7 gün üst üste giriş ödülü al', hedef: 7, ilerleme: (s) => s.daily.streak, odul: { gems: 5 } },
  { id: 'gorev-10', ad: 'Görev Adamı', acik: '10 görev tamamla', hedef: 10, ilerleme: (s) => s.stats.questsDone, odul: { coins: 150, keys: 1 } },
  { id: 'sandik-5', ad: 'Sandık Avcısı', acik: '5 sandık aç', hedef: 5, ilerleme: (s) => s.stats.chestsOpened, odul: { gems: 3 } },
  { id: 'cark-5', ad: 'Şanslı', acik: 'Şans çarkını 5 kez çevir', hedef: 5, ilerleme: (s) => s.stats.spins, odul: { coins: 100 } },
  { id: 'skin-1', ad: 'Yeni Görünüm', acik: 'Bir skin edin', hedef: 2, ilerleme: (s) => s.skins.length, odul: { coins: 100 } },
  { id: 'skin-hepsi', ad: 'Koleksiyoncu', acik: 'Tüm skinleri topla', hedef: 5, ilerleme: (s) => s.skins.length, odul: { gems: 10 } },
  { id: 'dusen', ad: 'Düşe Kalka', acik: '50 kez ölüp yeniden dene', hedef: 50, ilerleme: (s) => s.stats.death, odul: { coins: 100 } },
];
const hedefi = (b) => (typeof b.hedef === 'function' ? b.hedef() : b.hedef);
export const durum = (b) => {
  const s = getSave();
  const h = hedefi(b);
  const i = Math.min(h, Math.floor(b.ilerleme(s)));
  return { ilerleme: i, hedef: h, bitti: i >= h, alindi: !!s.ach[b.id]?.claimed };
};
// Yeni açılanları işaretle + toast
export function kontrol() {
  const s = getSave();
  let d = false;
  for (const b of BASARIMLAR) {
    const a = s.ach[b.id] || (s.ach[b.id] = { done: false, claimed: false });
    if (!a.done && durum(b).bitti) { a.done = true; d = true; toast(`Başarım: ${b.ad}`, 'icon-star'); }
  }
  if (d) writeSave();
}
export function odulAl(id) {
  const b = BASARIMLAR.find((x) => x.id === id);
  const a = getSave().ach[id];
  if (!b || !a?.done || a.claimed) return null;
  a.claimed = true;
  odulUygula(b.odul);
  return b.odul;
}
export const alinabilirSayisi = () => { kontrol(); return BASARIMLAR.filter((b) => { const a = getSave().ach[b.id]; return a?.done && !a.claimed; }).length; };
