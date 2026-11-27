// Sunucu istemcisi (docs/YEREL-KOPRU.md §2). Sunucuya ulaşılamazsa oyun hiç bozulmaz:
// her çağrı güvenli hata verir, bölüm raporları çevrimdışı kuyruğa alınıp sonra gönderilir, sıralama önbellekten gösterilir.
// Genişletilebilir: yeni uçlar için `api()` kullan (arkadaş, hayalet — docs/ARKADAS-HAYALET.md).
import { getSave, writeSave } from '../meta/save.js';
import { adDogrula, rastgeleAd } from '../meta/profil.js';
import { getSkin } from '../meta/save.js';

const TABAN = (import.meta.env?.VITE_API_URL || 'https://piksel.ziatstudio.com/api').replace(/\/+$/, '');
const ZAMAN_ASIMI = 8000;
const aktif = () => typeof window !== 'undefined' && typeof fetch === 'function'; // Node testlerinde ağ yok

const HATA_METNI = {
  'ad-gecersiz': 'Bu ad geçerli değil. 3-16 karakter; harf, rakam veya _ kullan.',
  'ad-alinmis': 'Bu ad başkası tarafından kullanılıyor. Başka bir ad dene.',
  kufur: 'Bu ad uygun değil. Başka bir ad seç.',
  'bolum-atlama': 'Bölüm sırası tutmadı, rapor kabul edilmedi.',
  'sure-kisa': 'Süre geçersiz görüldü, rapor kabul edilmedi.',
  'cok-istek': 'Çok hızlı denedin, biraz bekleyip tekrar dene.',
  yetkisiz: 'Oturum yenilenemedi, tekrar dene.',
  bulunamadi: 'Kayıt bulunamadı.',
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
  if (!aktif()) throw hata('ag');
  const ctl = new AbortController();
  const z = setTimeout(() => ctl.abort(), ZAMAN_ASIMI);
  const basliklar = { Accept: 'application/json' };
  if (govde !== undefined) basliklar['Content-Type'] = 'application/json';
  const tok = getSave().profil.token;
  if (auth && tok) basliklar.Authorization = `Bearer ${tok}`;
  let r;
  try {
    r = await fetch(TABAN + yol, { method: metod, headers: basliklar, body: govde !== undefined ? JSON.stringify(govde) : undefined, signal: ctl.signal });
  } catch (e) { throw hata(e?.name === 'AbortError' ? 'zaman' : 'ag'); }
  finally { clearTimeout(z); }
  let j = null;
  try { j = await r.json(); } catch { /* gövde yok/bozuk */ }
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
export async function siralama(tur = 'ilerleme', limit = 50) {
  const sv = getSave();
  try {
    const r = await api(`/siralama?tur=${tur}&limit=${limit}`);
    const kayitli = { liste: r.liste || [], ben: r.ben || null, zaman: Date.now() };
    sv.sunucu.siralama[tur] = kayitli; writeSave();
    return { ...kayitli, onbellek: false };
  } catch (e) {
    const o = sv.sunucu.siralama[tur];
    if (o) return { ...o, onbellek: true };
    throw e;
  }
}
