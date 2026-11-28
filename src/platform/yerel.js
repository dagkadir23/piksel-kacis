// Yerel köprü (docs/YEREL-KOPRU.md §1): reklam, mağaza ürünleri, satın alma.
// Expo kabuğu varsa WebView postMessage ile konuşur; yoksa (tarayıcı/Capacitor):
//  - ödüllü reklam = oyun içi 3 sn'lik "TEST REKLAMI" katmanı (her zaman),
//  - satın alma YALNIZCA Expo kabuğunda gerçektir. Kabuk yokken sahte satın alma (bedava ödül!) sadece
//    geliştirmede (import.meta.env.DEV) ya da VITE_SAHTE_MAGAZA=1 iken açılır; üretimde mağaza pasiftir.
// Phaser'a bağımlı değildir (Node testlerinde de yüklenir); sahte arayüzü ui/Katman.js bağlar (sahteKur).

const HATA_METNI = {
  iptal: 'İşlem iptal edildi.',
  yok: 'Reklam şu an yüklenemedi, biraz sonra tekrar dene.',
  ag: 'Bağlantı kurulamadı. İnternetini kontrol et.',
  zaman: 'İşlem zaman aşımına uğradı.',
  bilinmiyor: 'Beklenmeyen bir hata oldu.',
};
export const hataMetni = (kod) => HATA_METNI[kod] || HATA_METNI.bilinmiyor;
// Tiny5 yazı tipinde ₺ simgesi yok: "₺29,99" → "29,99 TL"
export const fiyatGoster = (f) => (typeof f === 'string' && f.includes('₺') ? `${f.replace('₺', '').trim()} TL` : f);
import { SADE } from '../config.js';
const hata = (kod) => { const e = new Error(kod); e.kod = kod; return e; };

export const kabukVar = () => typeof window !== 'undefined' && !!window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function';

// ---- kabuk isteği: id ile eşleşen yanıtı bekler, zaman aşımı vardır ----
let sayac = 0;
const bekleyen = new Map();
let bekleyenDinleyici = null;
export const bekleyenSatinAlmaDinle = (fn) => { bekleyenDinleyici = fn; };

if (typeof window !== 'undefined') {
  window.addEventListener('pk:yerel', (e) => {
    const d = e.detail || {};
    if (d.id === undefined || d.id === null) {
      if (d.t === 'bekleyenSatinAlma' && d.sku && d.token) { try { bekleyenDinleyici?.(d); } catch (err) { console.error(err); } }
      return;
    }
    const b = bekleyen.get(d.id);
    if (!b) return;
    bekleyen.delete(d.id);
    clearTimeout(b.z);
    if (d.ok) b.res(d.sonuc); else b.rej(hata(d.hata || 'bilinmiyor'));
  });
}

function iste(msg, ms) {
  return new Promise((res, rej) => {
    const id = ++sayac;
    const z = setTimeout(() => { bekleyen.delete(id); rej(hata('zaman')); }, ms);
    bekleyen.set(id, { res, rej, z });
    try { window.ReactNativeWebView.postMessage(JSON.stringify({ ...msg, id })); }
    catch { bekleyen.delete(id); clearTimeout(z); rej(hata('bilinmiyor')); }
  });
}

// ---- sahte mağaza kapısı ----
const SAHTE_MAGAZA = (() => { try { const e = import.meta.env; return !!(e && (e.DEV || e.VITE_SAHTE_MAGAZA === '1')); } catch { return false; } })();
// Mağaza kullanılabilir mi? Gerçek (Expo kabuğu) ya da yalnızca geliştirmede sahte.
export const magazaVar = () => !SADE && (kabukVar() || SAHTE_MAGAZA);

// ---- sahte mod ----
let sahteSurucu = null; // (istek) => Promise<any>; ui/Katman.js bağlar
export const sahteKur = (fn) => { sahteSurucu = fn; };
const SAHTE_FIYAT = {
  elmas_80: ['₺29,99', '80 Elmas'], elmas_250: ['₺79,99', '250 Elmas'], elmas_700: ['₺179,99', '700 Elmas'],
  altin_5000: ['₺29,99', '5000 Altın'], baslangic_paketi: ['₺49,99', 'Başlangıç Paketi'],
  karakter_paketi: ['₺99,99', 'Efsane Karakter Paketi'], reklamsiz: ['₺89,99', 'Reklamsız'],
};
const SAHTE_ANAHTAR = 'pikselkacis.sahte.satin';
const sahteSahip = () => { try { return JSON.parse(localStorage.getItem(SAHTE_ANAHTAR) || '[]'); } catch { return []; } };
const KALICI = ['baslangic_paketi', 'karakter_paketi', 'reklamsiz'];

// ---- genel API ----
// Ödüllü reklam. Çözülür: { odul: boolean }. Reddedilir: Error(kod) — iptal/yok/ag/zaman.
export function reklamOdullu() {
  if (kabukVar()) return iste({ t: 'reklam', tur: 'odullu' }, 90000).then((s) => ({ odul: !!s?.odul }));
  if (!sahteSurucu) return Promise.resolve({ odul: false });
  return sahteSurucu({ tur: 'odullu' }).then((ok) => ({ odul: !!ok }));
}
// Geçiş reklamı: her durumda çözülür (hata oyunu bekletmez).
export function reklamGecis() {
  if (kabukVar()) return iste({ t: 'reklam', tur: 'gecis' }, 30000).then(() => true, () => false);
  if (!sahteSurucu) return Promise.resolve(false);
  return sahteSurucu({ tur: 'gecis' }).then(() => true, () => false);
}
// [{ sku, fiyat:'₺29,99', baslik }]
export function urunler(skular) {
  if (kabukVar()) return iste({ t: 'urunler', skular }, 10000).then((l) => (Array.isArray(l) ? l.map((u) => ({ ...u, fiyat: fiyatGoster(u.fiyat) })) : []));
  if (!SAHTE_MAGAZA) return Promise.resolve([]);
  return Promise.resolve(skular.filter((s) => SAHTE_FIYAT[s]).map((sku) => ({ sku, fiyat: fiyatGoster(SAHTE_FIYAT[sku][0]), baslik: SAHTE_FIYAT[sku][1] })));
}
// Çözülür: { sku, token }. İptal → Error('iptal').
export function satinAl(sku) {
  if (kabukVar()) return iste({ t: 'satinal', sku }, 180000);
  if (!SAHTE_MAGAZA || !sahteSurucu) return Promise.reject(hata('yok'));
  const b = SAHTE_FIYAT[sku];
  return sahteSurucu({ tur: 'satin', sku, baslik: b?.[1] || sku, fiyat: fiyatGoster(b?.[0]) || '' }).then((ok) => {
    if (!ok) throw hata('iptal');
    if (KALICI.includes(sku)) { const l = sahteSahip(); if (!l.includes(sku)) try { localStorage.setItem(SAHTE_ANAHTAR, JSON.stringify([...l, sku])); } catch {} }
    return { sku, token: `test-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}` };
  });
}
// Çözülür: { skular:[...] } — sahip olunan kalıcı ürünler.
export function geriYukle() {
  if (kabukVar()) return iste({ t: 'geriYukle' }, 30000).then((s) => ({ skular: Array.isArray(s?.skular) ? s.skular : [] }));
  return Promise.resolve({ skular: SAHTE_MAGAZA ? sahteSahip() : [] });
}
// Paylaş (docs/ARKADAS-HAYALET.md): kabuk → navigator.share → panoya kopyala. Çözülür: 'paylasildi' | 'kopyalandi'.
export async function paylas(metin) {
  if (kabukVar()) { try { await iste({ t: 'paylas', metin }, 30000); return 'paylasildi'; } catch { /* aşağıya düş */ } }
  try { if (navigator.share) { await navigator.share({ text: metin }); return 'paylasildi'; } } catch (e) { if (e?.name === 'AbortError') return 'iptal'; }
  try { await navigator.clipboard.writeText(metin); return 'kopyalandi'; } catch { throw hata('bilinmiyor'); }
}
