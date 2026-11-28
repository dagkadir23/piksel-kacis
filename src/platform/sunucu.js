// Sunucu istemcisi (docs/YEREL-KOPRU.md §2). Sunucuya ulaşılamazsa oyun hiç bozulmaz:
// her çağrı güvenli hata verir, bölüm raporları çevrimdışı kuyruğa alınıp sonra gönderilir, sıralama önbellekten gösterilir.
// Genişletilebilir: yeni uçlar için `api()` kullan (arkadaş, hayalet — docs/ARKADAS-HAYALET.md).
import { getSave, writeSave } from '../meta/save.js';
import { SADE } from '../config.js';
import { adDogrula, rastgeleAd } from '../meta/profil.js';
import { getSkin } from '../meta/save.js';
import { sunucuKuyrugu, yerelHayalet, kuyrukCikar, coz } from '../meta/hayalet.js';

const TABAN = (import.meta.env?.VITE_API_URL || 'https://piksel.ziatstudio.com/api').replace(/\/+$/, '');
const ZAMAN_ASIMI = 4000; // sunucu yok / DNS yok → en fazla 4 sn asılır, sahne geçişleri hiçbir zaman bunu beklemez
// Sade sürümde (VITE_SADE=1) API istemcisi tamamen kapalıdır: fetch hiç çağrılmaz.
const aktif = () => !SADE && typeof window !== 'undefined' && typeof fetch === 'function'; // Node testlerinde de ağ yok
// Geri çekilme: ağ/zaman hatasından sonra bir süre istek atılmaz (2 sn → 4 → ... en çok 5 dk); bu sürede çağrılar anında 'ag' hatası verir, okumalar önbellekten gelir.
let ardisikHata = 0, yasakBitis = 0;
const geriCekil = () => { ardisikHata = Math.min(ardisikHata + 1, 8); yasakBitis = Date.now() + Math.min(300000, 2000 * 2 ** (ardisikHata - 1)); };
const duzeldi = () => { ardisikHata = 0; yasakBitis = 0; };

const HATA_METNI = {
  'ad-gecersiz': 'Bu ad geçerli değil. 3-16 karakter; harf, rakam veya _ kullan.',
  'ad-alinmis': 'Bu ad başkası tarafından kullanılıyor. Başka bir ad dene.',
  kufur: 'Bu ad uygun değil. Başka bir ad seç.',
  'bolum-atlama': 'Bölüm sırası tutmadı, rapor kabul edilmedi.',
  'sure-kisa': 'Süre geçersiz görüldü, rapor kabul edilmedi.',
  'cok-istek': 'Çok hızlı denedin, biraz bekleyip tekrar dene.',
  yetkisiz: 'Oturum yenilenemedi, tekrar dene.',
  bulunamadi: 'Kayıt bulunamadı.',
  'kod-gecersiz': 'Kod 6 karakter olmalı (harf ve 2-9 rakamları).',
  'kendi-kodun': 'Bu senin kendi kodun.',
  'arkadas-siniri': 'Arkadaş sınırına ulaşıldı (en fazla 100).',
  'istek-siniri': 'Bekleyen istek sınırına ulaşıldı. Biraz sonra tekrar dene.',
  yasak: 'Bu hayalete erişimin yok.',
  ag: 'Sunucuya ulaşılamadı. İnternetini kontrol et.',
  zaman: 'Sunucu yanıt vermedi, tekrar dene.',
  bilinmiyor: 'Beklenmeyen bir hata oldu.',
};
export const sunucuHataMetni = (kod) => HATA_METNI[kod] || HATA_METNI.bilinmiyor;
// Kuyruktan kalıcı olarak atılacak (tekrar denemenin anlamı olmayan) hatalar
const KALICI_RED = new Set(['bolum-atlama', 'sure-kisa', 'yetkisiz', 'bulunamadi', 'ad-gecersiz']);

const hata = (kod, durum) => { const e = new Error(kod); e.kod = kod; e.durum = durum; return e; };

export function cihazId() {
  const p = getSave().profil;
  if (!p.cihazId) {
    const u = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    p.cihazId = u; writeSave();
  }
  return p.cihazId;
}

// Düşük seviye istek. Çözülür: gövde (JSON). Reddedilir: Error(kod, durum).
export async function api(yol, { metod = 'GET', govde, auth = true } = {}) {
  if (!aktif() || Date.now() < yasakBitis) throw hata('ag');
  const ctl = new AbortController();
  const z = setTimeout(() => ctl.abort(), ZAMAN_ASIMI);
  const basliklar = { Accept: 'application/json' };
  if (govde !== undefined) basliklar['Content-Type'] = 'application/json';
  const tok = getSave().profil.token;
  if (auth && tok) basliklar.Authorization = `Bearer ${tok}`;
  let r;
  try {
    r = await fetch(TABAN + yol, { method: metod, headers: basliklar, body: govde !== undefined ? JSON.stringify(govde) : undefined, signal: ctl.signal });
  } catch (e) { clearTimeout(z); geriCekil(); throw hata(e?.name === 'AbortError' ? 'zaman' : 'ag'); }
  let j = null;
  try { j = await r.json(); } catch { /* gövde yok/bozuk */ }
  finally { clearTimeout(z); } // zaman aşımı gövde okumayı da kapsar
  duzeldi();
  if (!r.ok) throw hata(j?.hata || (r.status === 401 ? 'yetkisiz' : r.status === 429 ? 'cok-istek' : 'bilinmiyor'), r.status);
  return j ?? {};
}

// ---- kayıt / profil ----
let kayitSozu = null;
// Hesabı yoksa oluşturur; her seferinde dönen token'ı saklar (sunucu aynı cihazda yeni token üretir).
export function kayit(istenenAd) {
  if (kayitSozu) return kayitSozu;
  kayitSozu = (async () => {
    const p = getSave().profil;
    let ad = istenenAd || p.ad || rastgeleAd();
    for (let deneme = 0; ; deneme++) {
      try {
        const r = await api('/kayit', { metod: 'POST', auth: false, govde: { cihazId: cihazId(), ad, karakter: getSkin() } });
        p.token = r.token; p.oyuncuId = r.oyuncuId;
        if (r.ad) p.ad = r.ad; // sunucu adı değiştirmiş olabilir (adDegisti) ya da mevcut hesap
        if (r.arkadasKodu) p.arkadasKodu = r.arkadasKodu;
        writeSave();
        return r;
      } catch (e) {
        // otomatik üretilen ad doluysa başka ad dene; kullanıcının seçtiği ad hatası kullanıcıya gösterilir
        if (!istenenAd && ['ad-alinmis', 'kufur', 'ad-gecersiz'].includes(e.kod) && deneme < 4) { ad = rastgeleAd(); continue; }
        throw e;
      }
    }
  })().finally(() => { kayitSozu = null; });
  return kayitSozu;
}
const girisli = async () => { if (!getSave().profil.token) await kayit(); };
// Yetki hatasında bir kez yeniden kayıt olup tekrar dener
async function yetkili(yol, secenek) {
  await girisli();
  try { return await api(yol, secenek); }
  catch (e) { if (e.kod !== 'yetkisiz') throw e; getSave().profil.token = ''; await kayit(); return api(yol, secenek); }
}

// Takma ad / karakter güncelle. { ok, hata?, kod?, cevrimdisi? } döner; yerel ad yalnızca sunucu kabul ederse (ya da çevrimdışıysa) değişir.
export async function profilGuncelle({ ad, karakter } = {}) {
  const p = getSave().profil;
  try {
    let tamam = false;
    if (!p.token) { const r = await kayit(ad); tamam = !ad || r.ad === ad; }
    if (!tamam) {
      const govde = {}; if (ad) govde.ad = ad; if (karakter) govde.karakter = karakter;
      const r = await yetkili('/profil', { metod: 'POST', govde });
      if (r?.profil?.ad) p.ad = r.profil.ad;
    }
    if (ad) { if (!p.ad) p.ad = ad; p.adBekliyor = false; p.adSoruldu = true; }
    writeSave();
    return { ok: true };
  } catch (e) {
    if (e.kod === 'ag' || e.kod === 'zaman') { if (ad) { p.ad = ad; p.adBekliyor = true; p.adSoruldu = true; writeSave(); } return { ok: true, cevrimdisi: true }; }
    return { ok: false, kod: e.kod, hata: sunucuHataMetni(e.kod) };
  }
}
export const profilGetir = (oyuncuId) => api(`/profil/${oyuncuId}`);
export const benimProfilim = async () => { const id = getSave().profil.oyuncuId; if (!id) throw hata('yok'); return (await api(`/profil/${id}`)).profil; };

// ---- bölüm raporu (çevrimdışı kuyruklu) ----
const kuyruk = () => getSave().sunucu.kuyruk;
export function kuyrugaAl(bolum, yildiz, sureMs) {
  const k = kuyruk();
  k.push({ bolum, yildiz, sureMs: Math.round(sureMs) });
  if (k.length > 200) k.splice(0, k.length - 200);
  writeSave();
}
let bosaltiyor = null;
// Kuyruğu sırayla gönderir; ağ yoksa durur. Çözülür: son başarılı yanıt ({enIleriBolum, yildiz, sira}) ya da null.
export function kuyrukBosalt() {
  if (bosaltiyor) return bosaltiyor;
  bosaltiyor = (async () => {
    let son = null;
    try {
      const sv = getSave();
      if (sv.profil.adBekliyor && sv.profil.ad) await profilGuncelle({ ad: sv.profil.ad });
      while (kuyruk().length) {
        const it = kuyruk()[0];
        try { son = await yetkili('/bolum', { metod: 'POST', govde: it }); kuyruk().shift(); writeSave(); }
        catch (e) {
          if (KALICI_RED.has(e.kod)) { kuyruk().shift(); writeSave(); continue; }
          break; // ağ / çok-istek: sonra tekrar
        }
      }
      if (!kuyruk().length) await hayaletKuyrukBosalt(); // hayalet, bölüm raporundan SONRA gider
    } catch { /* sessiz */ }
    return son;
  })().finally(() => { bosaltiyor = null; });
  return bosaltiyor;
}
// Bölüm bitince: kuyruğa al, göndermeyi dene. Çözülür: { sira, onceki, gecilen, enIleriBolum } ya da null (veri yok).
export async function bolumRapor(bolum, yildiz, sureMs) {
  kuyrugaAl(bolum, yildiz, sureMs);
  const sv = getSave();
  const onceki = sv.sunucu.son?.sira ?? null;
  const r = await kuyrukBosalt();
  if (!r) return null;
  const sira = r.sira ?? null;
  sv.sunucu.son = { sira, enIleriBolum: r.enIleriBolum, yildiz: r.yildiz, zaman: Date.now() };
  writeSave();
  return { sira, onceki, gecilen: sira && onceki && sira < onceki ? onceki - sira : 0, enIleriBolum: r.enIleriBolum };
}
export const motivasyonMetni = (r) => {
  if (!r || !r.sira) return '';
  if (r.gecilen > 0) return `Sıralamada ${r.sira}. oldun, ${r.gecilen} kişiyi geçtin!`;
  return `Sıralamadaki yerin: ${r.sira}.`;
};

// ---- sıralama ----
// tur: 'ilerleme' | 'yildiz'. Çözülür: { liste, ben, onbellek:boolean, zaman }. Hiç veri yoksa reddedilir.
export async function siralama(tur = 'ilerleme', limit = 50, kapsam = '') {
  const sv = getSave();
  const ok = kapsam ? `${tur}:${kapsam}` : tur; // önbellek anahtarı
  try {
    const r = kapsam ? await yetkili(`/siralama?tur=${tur}&limit=${limit}&kapsam=${kapsam}`) : await api(`/siralama?tur=${tur}&limit=${limit}`);
    const kayitli = { liste: r.liste || [], ben: r.ben || null, zaman: Date.now() };
    sv.sunucu.siralama[ok] = kayitli; writeSave();
    return { ...kayitli, onbellek: false };
  } catch (e) {
    const o = sv.sunucu.siralama[ok];
    if (o) return { ...o, onbellek: true };
    throw e;
  }
}

// ---- arkadaşlar (docs/ARKADAS-HAYALET.md §1) ----
// Çözülür: { arkadaslar, gelen, giden, olaylar, onbellek, zaman }. Ağ yoksa son başarılı yanıt (onbellek:true); hiç yoksa reddedilir.
export async function arkadasListe() {
  const sv = getSave();
  try {
    const r = await yetkili('/arkadas');
    const k = { arkadaslar: r.arkadaslar || [], gelen: r.gelen || [], giden: r.giden || [], olaylar: r.olaylar || [], zaman: Date.now() };
    sv.sunucu.arkadas = k; writeSave();
    return { ...k, onbellek: false };
  } catch (e) {
    if (sv.sunucu.arkadas) return { ...sv.sunucu.arkadas, onbellek: true };
    throw e;
  }
}
// Kod (6 karakter) ya da ad. Çözülür: 'gonderildi' | 'zaten-arkadas' | 'karsilikli-kabul'. Hata: Error(kod).
export async function arkadasEkle(girdi) {
  const t = String(girdi || '').trim();
  if (!t) throw hata('kod-gecersiz');
  if (/^[A-Za-z2-9]{6}$/.test(t)) {
    try { return (await yetkili('/arkadas/ekle', { metod: 'POST', govde: { kod: t.toUpperCase() } })).durum; }
    catch (e) { if (e.kod !== 'bulunamadi') throw e; /* 6 harfli bir ad olabilir */ }
  }
  return (await yetkili('/arkadas/ekle', { metod: 'POST', govde: { ad: t } })).durum;
}
export const arkadasYanit = (oyuncuId, kabul) => yetkili('/arkadas/yanit', { metod: 'POST', govde: { oyuncuId, kabul: !!kabul } });
export const arkadasSil = (oyuncuId) => yetkili('/arkadas/sil', { metod: 'POST', govde: { oyuncuId } });
// Ana menü bildirimi için hafif özet (60 sn önbellekli). Çözülür: { gelen, olay } (olay: görülmemiş en yeni 'rekor-kirildi' ya da null) ya da null.
let ozetZaman = 0, ozetSonuc = null;
export async function arkadasOzet(zorla = false) {
  if (!zorla && Date.now() - ozetZaman < 60000) return ozetSonuc;
  const sv = getSave();
  if (!sv.profil.token && !sv.profil.oyuncuId) return null; // hiç kaydolmamış: sorma
  try {
    const r = await arkadasListe();
    if (r.onbellek) return ozetSonuc;
    const g = sv.arkadas.gorulen || 0;
    const yeni = r.olaylar.filter((o) => o.tur === 'rekor-kirildi' && o.zaman > g).sort((a, b) => b.zaman - a.zaman);
    ozetSonuc = { gelen: r.gelen.length, olay: yeni[0] || null, olaySayisi: yeni.length };
    ozetZaman = Date.now();
    return ozetSonuc;
  } catch { return ozetSonuc; }
}
export function olaylariGordu(zaman) {
  const sv = getSave();
  if (zaman > (sv.arkadas.gorulen || 0)) { sv.arkadas.gorulen = zaman; writeSave(); }
  if (ozetSonuc) ozetSonuc = { ...ozetSonuc, olay: null, olaySayisi: 0 };
}
export function ozetSifirla() { ozetZaman = 0; }

// ---- hayalet ----
// Kendi hayaletini sunucuya yollar; çözülür: { kaydedildi }. Hatalar çağırana gider (kuyruk yönetimi hayaletKuyrukBosalt'ta).
export const hayaletYukle = (bolum, sureMs, veri) => yetkili('/hayalet', { metod: 'POST', govde: { bolum, sureMs, veri } });
const KALICI_HAYALET_RED = new Set(['sure-tutarsiz', 'sure-kisa', 'veri-gecersiz', 'cok-buyuk', 'bolum-gecersiz', 'yetkisiz', 'bulunamadi']);
let hBosaltiyor = null;
// Yerelde saklı ama sunucuya gitmemiş hayaletleri yollar (bölüm kuyruğu boşken çağrılır). Ağ yoksa durur, sonra tekrar dener.
export function hayaletKuyrukBosalt() {
  if (hBosaltiyor) return hBosaltiyor;
  hBosaltiyor = (async () => {
    for (const bolum of sunucuKuyrugu()) {
      const h = yerelHayalet(bolum);
      if (!h) { kuyrukCikar(bolum); continue; }
      try { await hayaletYukle(bolum, h.ms, h.v); kuyrukCikar(bolum); }
      catch (e) {
        if (KALICI_HAYALET_RED.has(e.kod)) { kuyrukCikar(bolum); continue; }
        break; // ağ / bolum-tamamlanmadi / çok-istek: sonra
      }
    }
  })().catch(() => {}).finally(() => { hBosaltiyor = null; });
  return hBosaltiyor;
}
// Bekleyen her şeyi (bölüm raporları + hayaletler) göndermeyi dener; sessiz.
export const bekleyenleriGonder = () => (kuyruk().length || sunucuKuyrugu().length ? kuyrukBosalt() : Promise.resolve(null));
// Bu bölümde hayaleti olan arkadaşlar: [{ oyuncuId, ad, karakter, sureMs }] (süreye göre artan). Ağ yoksa reddedilir.
export async function hayaletArkadaslar(bolum) { return (await yetkili(`/hayalet/arkadaslar/${bolum}`)).liste || []; }
const hayaletOnbellek = new Map();
// Çözülür: { oyuncuId, ad, karakter, sureMs, h (çözülmüş), veri }. Bozuk veri → Error('bilinmiyor').
export async function hayaletGetir(oyuncuId, bolum, bilinenSure) {
  const k = `${oyuncuId}:${bolum}`;
  const o = hayaletOnbellek.get(k);
  if (o && o.sureMs === bilinenSure) return o; // liste süresi aynıysa önbellek geçerli
  const r = await yetkili(`/hayalet/${oyuncuId}/${bolum}`);
  const h = coz(r.veri);
  if (!h) throw hata('bilinmiyor');
  const s = { ...r, h };
  hayaletOnbellek.set(k, s);
  return s;
}
