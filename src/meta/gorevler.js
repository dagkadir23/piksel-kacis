// Günlük (3) + haftalık (1) görevler. Tarih tohumlu; aynı gün aynı görevler.
import { getSave, writeSave, enYuksekAcik } from './save.js';
import { gunAnahtari, haftaAnahtari, hash, tohumlu, toast, ev } from './ortak.js';
import { odulUygula } from './ekonomi.js';

const say = (n) => n.toLocaleString('tr-TR');
// Her tür: make(L, rng) -> { target, param? }; metin(q); on: { stat?: (s)=>n, complete?: (p,q)=>n, fail?: (p,q)=>n }; mode 'add' | 'max'; min: açılan bölüm
// L = oyuncunun ulaştığı en ileri bölüm (1..)
const ad = (L, taban, adim, kat = 5) => Math.round((taban + adim * Math.floor(L / 6)) / kat) * kat;
const enemy = (s, e) => s.type === 'kill' && s.enemy === e ? (s.n || 1) : 0;

export const TURLER = [
  { id: 'altin', min: 1, make: (L) => ({ target: ad(L, 30, 12) }), metin: (q) => `${say(q.target)} altın topla`, on: { stat: (s) => s.type === 'coin' ? (s.n || 1) : 0 } },
  { id: 'altin-bolum', min: 2, mode: 'max', make: (L) => ({ target: ad(L, 20, 5) }), metin: (q) => `Tek bölümde ${q.target} altın topla`, on: { complete: (p) => p.coins || 0 } },
  { id: 'kill', min: 3, make: (L) => ({ target: ad(L, 5, 2, 1) }), metin: (q) => `${q.target} canavar öldür`, on: { stat: (s) => s.type === 'kill' ? (s.n || 1) : 0 } },
  { id: 'tirtil', min: 2, make: (L) => ({ target: ad(L, 4, 1, 1) }), metin: (q) => `${q.target} tırtılın üstüne zıpla`, on: { stat: (s) => s.type === 'stomp' && (!s.enemy || s.enemy === 'grub') ? (s.n || 1) : 0 } },
  { id: 'stomp', min: 3, make: (L) => ({ target: ad(L, 6, 2, 1) }), metin: (q) => `${q.target} canavarın üstüne zıpla`, on: { stat: (s) => s.type === 'stomp' ? (s.n || 1) : 0 } },
  { id: 'bolum', min: 1, make: (L) => ({ target: L < 8 ? 2 : L < 25 ? 3 : 4 }), metin: (q) => `${q.target} bölüm bitir`, on: { complete: () => 1 } },
  { id: 'hasarsiz', min: 2, make: (L) => ({ target: L < 20 ? 1 : 2 }), metin: (q) => q.target > 1 ? `${q.target} bölümü hasarsız bitir` : 'Bir bölümü hasarsız bitir', on: { complete: (p) => (p.damageTaken || 0) === 0 ? 1 : 0 } },
  { id: 'elmas3', min: 3, make: () => ({ target: 1 }), metin: () => '3 elmaslı bir bölüm bitir', on: { complete: (p) => (p.gems?.length || 0) >= 3 ? 1 : 0 } },
  { id: 'elmas', min: 2, make: (L) => ({ target: L < 15 ? 2 : 4 }), metin: (q) => `${q.target} elmas topla`, on: { stat: (s) => s.type === 'gem' ? (s.n || 1) : 0 } },
  { id: 'hizli', min: 3, make: (L, r) => ({ target: 1, param: [75, 90, 120][Math.floor(r() * 3)] }), metin: (q) => `Bir bölümü ${q.param} sn altında bitir`, on: { complete: (p, q) => p.timeMs && p.timeMs <= q.param * 1000 ? 1 : 0 } },
  { id: 'ates', min: 4, make: (L) => ({ target: ad(L, 15, 4) }), metin: (q) => `${q.target} kez ateş et`, on: { stat: (s) => s.type === 'shoot' ? (s.n || 1) : 0 } },
  { id: 'ziplama', min: 1, make: (L) => ({ target: ad(L, 40, 10, 10) }), metin: (q) => `${q.target} kez zıpla`, on: { stat: (s) => s.type === 'jump' ? (s.n || 1) : 0 } },
  { id: 'buton', min: 5, make: (L) => ({ target: L < 30 ? 2 : 4 }), metin: (q) => `${q.target} butona bas`, on: { stat: (s) => s.type === 'button' ? (s.n || 1) : 0 } },
  { id: 'ari', min: 4, make: (L) => ({ target: ad(L, 3, 1, 1) }), metin: (q) => `${q.target} arı vur`, on: { stat: (s) => enemy(s, 'bee') } },
  { id: 'sinek', min: 5, make: (L) => ({ target: ad(L, 3, 1, 1) }), metin: (q) => `${q.target} sinek vur`, on: { stat: (s) => enemy(s, 'fly') } },
  { id: 'tum-altin', min: 3, make: () => ({ target: 1 }), metin: () => 'Bir bölümde tüm altınları topla', on: { complete: (p) => p.coinsTotal > 0 && p.coins >= p.coinsTotal ? 1 : 0 } },
  { id: 'olumsuz', min: 3, make: () => ({ target: 1 }), metin: () => 'Bir bölümü hiç ölmeden bitir', on: { complete: (p) => (p.deaths || 0) === 0 ? 1 : 0 } },
];

export const HAFTALIK_TURLER = [
  { id: 'h-altin', make: (L) => ({ target: ad(L, 400, 60, 50) }), metin: (q) => `Bu hafta ${say(q.target)} altın topla`, on: { stat: (s) => s.type === 'coin' ? (s.n || 1) : 0 } },
  { id: 'h-bolum', make: (L) => ({ target: L < 15 ? 8 : 12 }), metin: (q) => `Bu hafta ${q.target} bölüm bitir`, on: { complete: () => 1 } },
  { id: 'h-kill', make: (L) => ({ target: ad(L, 30, 6, 5) }), metin: (q) => `Bu hafta ${q.target} canavar öldür`, on: { stat: (s) => s.type === 'kill' ? (s.n || 1) : 0 } },
  { id: 'h-hasarsiz', make: () => ({ target: 5 }), metin: (q) => `Bu hafta ${q.target} bölümü hasarsız bitir`, on: { complete: (p) => (p.damageTaken || 0) === 0 ? 1 : 0 } },
  { id: 'h-elmas', make: () => ({ target: 9 }), metin: (q) => `Bu hafta ${q.target} elmas topla`, on: { stat: (s) => s.type === 'gem' ? (s.n || 1) : 0 } },
];

const turBul = (id) => TURLER.find((t) => t.id === id) || HAFTALIK_TURLER.find((t) => t.id === id);

function odulSec(rng, agir) {
  const r = rng();
  if (r < 0.62) return { coins: Math.round((25 + agir * 20 + Math.floor(rng() * 4) * 5) / 5) * 5 };
  if (r < 0.88) return { gems: 1 + (agir > 2 ? 1 : 0) };
  return { keys: 1 };
}

// Saf: aynı (gün, seviye) → aynı görevler.
export function gunlukSec(gun, L) {
  const rng = tohumlu(hash('g:' + gun));
  const havuz = TURLER.filter((t) => t.min <= Math.max(1, L));
  const yedek = TURLER.filter((t) => t.min <= 3);
  const liste = [];
  const kaynak = [...(havuz.length >= 3 ? havuz : yedek)];
  for (let i = 0; i < 3 && kaynak.length; i++) {
    const t = kaynak.splice(Math.floor(rng() * kaynak.length), 1)[0];
    const m = t.make(Math.max(1, L), rng);
    liste.push({ id: t.id, target: m.target, param: m.param || 0, progress: 0, claimed: false, reward: odulSec(rng, i) });
  }
  return liste;
}
export function haftalikSec(hafta, L) {
  const rng = tohumlu(hash('h:' + hafta));
  const t = HAFTALIK_TURLER[Math.floor(rng() * HAFTALIK_TURLER.length)];
  const m = t.make(Math.max(1, L), rng);
  return { id: t.id, target: m.target, param: 0, progress: 0, claimed: false, reward: { coins: 300, gems: 8, keys: 2 } };
}
export const BONUS_ODUL = { coins: 60, keys: 1 };

let gunlukGunuOverride = null;
export function yenile() { // gün/hafta değiştiyse yenile
  const s = getSave();
  const q = s.quests;
  const bugun = gunlukGunuOverride || gunAnahtari();
  const hafta = haftaAnahtari();
  let degisti = false;
  if (q.day !== bugun || !q.list.length) {
    q.day = bugun; q.list = gunlukSec(bugun, enYuksekAcik()); q.bonusClaimed = false; degisti = true;
  }
  if (q.week !== hafta || !q.weekly) {
    q.week = hafta; q.weekly = haftalikSec(hafta, enYuksekAcik()); degisti = true;
  }
  if (degisti) writeSave();
  return q;
}
export const gunlukler = () => yenile().list;
export const haftalik = () => yenile().weekly;
export const metin = (q) => turBul(q.id)?.metin(q) || q.id;
export const bitti = (q) => q.progress >= q.target;
export const hepsiBitti = () => yenile().list.every(bitti);
export function alinabilir() { // alınmamış ödül sayısı
  const q = yenile();
  let n = q.list.filter((x) => bitti(x) && !x.claimed).length;
  if (bitti(q.weekly) && !q.weekly.claimed) n++;
  if (hepsiBitti() && !q.bonusClaimed) n++;
  return n;
}
export function odulAl(q) {
  if (!bitti(q) || q.claimed) return null;
  q.claimed = true;
  odulUygula(q.reward);
  return q.reward;
}
export function bonusAl() {
  const q = yenile();
  if (!hepsiBitti() || q.bonusClaimed) return null;
  q.bonusClaimed = true;
  odulUygula(BONUS_ODUL);
  return BONUS_ODUL;
}

// İlerleme günlüğü (Result "ilerleyen görevler" için); level:start'ta sıfırlanır.
let gunluk = new Map();
export const ilerlemeSifirla = () => { gunluk = new Map(); };
export const ilerlemeler = () => [...gunluk.values()];

function isle(kind, yuk) {
  const q = yenile();
  const hepsi = [...q.list, q.weekly];
  const oncekiHepsi = hepsiBitti();
  let degisti = false, onemli = false;
  for (const g of hepsi) {
    const t = turBul(g.id);
    const fn = t?.on?.[kind];
    if (!fn || bitti(g)) continue;
    const n = fn(yuk, g);
    if (!n) continue;
    const eski = g.progress;
    g.progress = Math.min(g.target, t.mode === 'max' ? Math.max(g.progress, n) : g.progress + n);
    if (g.progress === eski) continue;
    degisti = true;
    const k = g.id + (q.weekly === g ? ':h' : '');
    const kay = gunluk.get(k) || { q: g, from: eski };
    gunluk.set(k, { q: g, from: kay.from, to: g.progress });
    if (bitti(g)) {
      getSave().stats.questsDone++; onemli = true;
      toast(`Görev tamamlandı: ${metin(g)}`, 'icon-quest');
    }
  }
  if (!oncekiHepsi && hepsiBitti()) onemli = true;
  if (!oncekiHepsi && hepsiBitti()) toast('3 görev bitti: bonus sandık hazır!', 'icon-gift');
  if (onemli || (degisti && kind === 'complete')) writeSave();
}
export const gorevStat = (s) => isle('stat', s);
export const gorevBolum = (p) => isle('complete', p);
export const _gunKur = (g) => { gunlukGunuOverride = g; };
export { ev };
