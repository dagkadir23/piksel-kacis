// Sürümlü kayıt. Dışa aktarılan sözleşme imzaları: getSave, writeSave, getSkin, getSetting, isLevelUnlocked.
import { SAVE_KEY, HEPSI_ACIK } from '../config.js';
import { ev, gunAnahtari } from './ortak.js';

export const SAVE_VERSION = 3;

const varsayilan = () => ({
  v: SAVE_VERSION,
  coins: 0, gems: 0, keys: 0,
  levels: {},              // { [id]: { done, gems:[0,1,2], bestMs, bestCoins } }
  skin: 'blue', skins: ['blue'], skinShards: {},
  settings: { sound: true, music: true, haptics: true },
  stats: {
    coin: 0, gem: 0, kill: 0, jump: 0, shoot: 0, stomp: 0, button: 0, death: 0,
    levelsDone: 0, playMs: 0, firstClears: 0, noDamage: 0, chestsOpened: 0, spins: 0, questsDone: 0, dailyClaims: 0, coinsSpent: 0,
  },
  quests: { day: '', list: [], bonusClaimed: false, week: '', weekly: null },
  daily: { streak: 0, lastClaim: '', lastSpin: '', ekCark: 0 },
  chest: { progress: 0 },  // anahtar için tamamlanan bölüm sayacı
  ach: {},                 // { [id]: { done, claimed } }
  profil: { ad: '', adSoruldu: false, adBekliyor: false, oyuncuId: 0, token: '', cihazId: '', arkadasKodu: '' },
  reklam: { gun: '', odullu: 0, elmas: 0, cark: 0, anahtar: 0, gecisSayac: 0, sonGecis: 0 }, // gün bazlı sayaçlar
  satin: { tokenlar: [], kalici: [] },   // işlenmiş satın alma token'ları, sahip olunan kalıcı SKU'lar
  teklif: { ilkGun: '', baslangicGosterildi: false },
  sunucu: { kuyruk: [], siralama: {}, son: null, arkadas: null }, // çevrimdışı bölüm raporları, sıralama ve arkadaş listesi önbelleği
  arkadas: { odul: {}, gorulen: 0 }, // rakip ödülü verilen 'bolum:oyuncuId' anahtarları; görülen en son olay zamanı
});

function birlestir(taban, kayit) {
  if (Array.isArray(taban)) return Array.isArray(kayit) ? kayit : taban;
  if (taban && typeof taban === 'object') {
    const o = {};
    const k = kayit && typeof kayit === 'object' ? kayit : {};
    for (const key of Object.keys(taban)) o[key] = birlestir(taban[key], k[key]);
    for (const key of Object.keys(k)) if (!(key in o)) o[key] = k[key];
    return o;
  }
  return kayit === undefined || kayit === null || typeof kayit !== typeof taban ? taban : kayit;
}

// Eski sürümlerden göç.
export function goc(ham) {
  const s = ham && typeof ham === 'object' ? ham : {};
  const ver = s.v || 1;
  if (ver < 2) {
    for (const id of Object.keys(s.levels || {})) {
      const l = s.levels[id];
      l.done = !!l.done;
      l.gems = Array.isArray(l.gems) ? l.gems : [];
      l.bestCoins = l.bestCoins || 0;
    }
    if (s.skin && !s.skins) s.skins = ['blue', s.skin];
  }
  const out = birlestir(varsayilan(), s);
  out.v = SAVE_VERSION;
  if (!out.teklif.ilkGun) out.teklif.ilkGun = gunAnahtari();
  if (!out.skins.includes('blue')) out.skins.unshift('blue');
  if (!out.skins.includes(out.skin)) out.skin = 'blue';
  return out;
}

// "Hepsi açık" sürümü (VITE_HEPSI_ACIK=1): her açılışta tüm karakterler açık, bol altın/elmas/anahtar garanti edilir.
const TUM_SKINLER = ['blue', 'green', 'red', 'yellow', 'tilki', 'kedi', 'kurbaga', 'purple', 'robot', 'ninja', 'astronot', 'ejderha', 'sovalye'];
const BOL = 999999;
export function hepsiAcikUygula(s) {
  if (!HEPSI_ACIK) return s;
  for (const k of TUM_SKINLER) if (!s.skins.includes(k)) s.skins.push(k);
  s.coins = Math.max(s.coins, BOL); s.gems = Math.max(s.gems, BOL); s.keys = Math.max(s.keys, 99);
  s.reklam.odullu = 0;
  return s;
}
let cache = null;
export function getSave() {
  if (cache) return cache;
  try { cache = goc(JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { cache = goc({}); }
  hepsiAcikUygula(cache);
  return cache;
}
export function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(getSave())); } catch {}
  ev.emit('save', {});
}
export function resetSave() { cache = hepsiAcikUygula(goc({})); writeSave(); return cache; }
export function _onbellekSil() { cache = null; }

export const getSkin = () => getSave().skin || 'blue';
export const getSetting = (k) => getSave().settings?.[k] !== false;
export const isLevelUnlocked = (id) => id === 1 || HEPSI_ACIK || !!getSave().levels[id - 1]?.done;

export function setSetting(k, v) { getSave().settings[k] = !!v; writeSave(); }
export const levelKaydi = (id) => getSave().levels[id] || null;
export function enYuksekAcik() { // oynanabilir en ileri bölüm no (1..)
  const l = getSave().levels;
  let m = 0;
  for (const id of Object.keys(l)) if (l[id].done) m = Math.max(m, +id);
  return m + 1;
}
export function enIleriBitirilen() { return enYuksekAcik() - 1; }
