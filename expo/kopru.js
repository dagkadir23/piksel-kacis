// WebView <-> yerel köprü (docs/YEREL-KOPRU.md §1). Oyun mesaj yollar, kabuk 'pk:yerel' olayıyla yanıtlar.
// Reklam / mağaza modülleri Expo Go'da yoktur: require try/catch içinde, yoksa güvenli hata ('yok').
import { Share } from 'react-native';
import * as Haptics from 'expo-haptics';
import ayarlar from './ayarlar';

let Reklam = null;
try { Reklam = require('react-native-google-mobile-ads'); } catch { Reklam = null; }
let Iap = null;
try { Iap = require('expo-iap'); } catch { Iap = null; }

const kimlik = ayarlar.testModu ? ayarlar.test : ayarlar.gercek;
const urunTanim = ayarlar.urunler;
const zamanAsimi = (ms) => new Promise((_, r) => setTimeout(() => r(new Error('zaman')), ms));
const hataKodu = (e) => {
  const m = String((e && (e.code || e.message)) || e || '').toLowerCase();
  if (/cancel|iptal|user-?cancel|e_user_cancelled/.test(m)) return 'iptal';
  if (/network|ag|service-?unavailable|e_network/.test(m)) return 'ag';
  if (/item|unavailable|not.?found|sku|yok|zaman|no.?fill|e_item_unavailable/.test(m)) return 'yok';
  return 'bilinmiyor';
};

export function koprukur(gonder /* (detail) => void */) {
  let reklamHazir = false;
  const bekleyenIstek = {}; // sku -> id (satın alma yanıtı bekleyen)
  let iapHazir = null;
  let acilisTarandi = false;

  function reklamBaslat() {
    if (reklamHazir || !Reklam) return;
    reklamHazir = true;
    try { Reklam.default().initialize().catch(() => {}); } catch { /* sessiz */ }
  }

  // Tek reklam: yükle -> göster -> kapanınca sonuç
  function reklamGoster(tur) {
    return new Promise((coz, red) => {
      if (!Reklam || !kimlik.odulluBirim) return red(new Error('yok'));
      reklamBaslat();
      const { RewardedAd, InterstitialAd, AdEventType, RewardedAdEventType } = Reklam;
      const odullu = tur === 'odullu';
      const birim = odullu ? kimlik.odulluBirim : kimlik.gecisBirim;
      let ad;
      try { ad = (odullu ? RewardedAd : InterstitialAd).createForAdRequest(birim); } catch (e) { return red(new Error('yok')); }
      let odul = false, bitti = false;
      const son = (f) => { if (bitti) return; bitti = true; temizle.forEach((t) => { try { t(); } catch { /* */ } }); clearTimeout(zm); f(); };
      const temizle = [];
      const zm = setTimeout(() => son(() => red(new Error('yok'))), 20000);
      const yuklendi = odullu ? RewardedAdEventType.LOADED : AdEventType.LOADED;
      temizle.push(ad.addAdEventListener(yuklendi, () => { try { ad.show(); } catch (e) { son(() => red(new Error('yok'))); } }));
      if (odullu) temizle.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { odul = true; }));
      temizle.push(ad.addAdEventListener(AdEventType.CLOSED, () => son(() => coz(odullu ? { odul } : {}))));
      temizle.push(ad.addAdEventListener(AdEventType.ERROR, () => son(() => red(new Error('yok')))));
      try { ad.load(); } catch (e) { son(() => red(new Error('yok'))); }
    });
  }

  // --- Mağaza ---
  async function iapAc() {
    if (!Iap) throw new Error('yok');
    if (!iapHazir) {
      iapHazir = Iap.initConnection().then(() => {
        Iap.purchaseUpdatedListener(satinAlmaGeldi);
        Iap.purchaseErrorListener(satinAlmaHata);
        return true;
      }).catch((e) => { iapHazir = null; throw e; });
    }
    return iapHazir;
  }

  const tuketilebilirMi = (sku) => !!(urunTanim[sku] && urunTanim[sku].tuketilebilir);

  // Mağazadan gelen satın alma: tüketilebilirleri hemen tüket, kalıcıları onayla (acknowledge)
  async function satinAlmaGeldi(p) {
    const sku = p.productId || p.id;
    const token = p.purchaseToken || p.purchaseTokenAndroid || '';
    try { await Iap.finishTransaction({ purchase: p, isConsumable: tuketilebilirMi(sku) }); } catch { /* tekrar denenir (açılışta) */ }
    const id = bekleyenIstek[sku];
    if (id != null) { delete bekleyenIstek[sku]; gonder({ id, ok: true, sonuc: { sku, token } }); }
    else gonder({ t: 'bekleyenSatinAlma', sku, token });
  }
  function satinAlmaHata(e) {
    const sku = e && (e.productId || e.sku);
    const kod = hataKodu(e);
    const hedefler = sku && bekleyenIstek[sku] != null ? [sku] : Object.keys(bekleyenIstek);
    hedefler.forEach((s) => { const id = bekleyenIstek[s]; delete bekleyenIstek[s]; gonder({ id, ok: false, hata: kod }); });
  }

  // Açılışta yarım kalan satın almalar
  async function acilisTara() {
    if (acilisTarandi || !Iap) return;
    acilisTarandi = true;
    try {
      await iapAc();
      const liste = await Iap.getAvailablePurchases();
      for (const p of liste || []) {
        const sku = p.productId || p.id;
        if (tuketilebilirMi(sku)) await satinAlmaGeldi(p); // yarım kalan tüketilebilir -> oyuna bildir + tüket
      }
    } catch { /* mağaza yok: sessiz */ }
  }

  async function isle(m) {
    const yanit = (ok, v) => m.id != null && gonder(ok ? { id: m.id, ok: true, sonuc: v } : { id: m.id, ok: false, hata: v });
    try {
      switch (m.t) {
        case 'haptic': {
          const S = Haptics.ImpactFeedbackStyle;
          Haptics.impactAsync(m.s === 'heavy' ? S.Heavy : m.s === 'medium' ? S.Medium : S.Light).catch(() => {});
          return;
        }
        case 'reklam':
          try { yanit(true, await reklamGoster(m.tur)); } catch (e) { yanit(false, 'yok'); }
          return;
        case 'paylas':
          try { await Share.share({ message: String(m.metin || '') }); yanit(true, {}); } catch { yanit(false, 'bilinmiyor'); }
          return;
        case 'urunler': {
          try {
            await iapAc();
            const skular = (m.skular && m.skular.length ? m.skular : Object.keys(urunTanim));
            const liste = (await Iap.fetchProducts({ skus: skular, type: 'in-app' })) || [];
            yanit(true, liste.map((u) => ({ sku: u.id, fiyat: u.displayPrice || '', baslik: u.title || u.nameAndroid || u.name || u.id })));
          } catch (e) { yanit(false, hataKodu(e)); }
          return;
        }
        case 'satinal': {
          try {
            await iapAc();
            const liste = (await Iap.fetchProducts({ skus: [m.sku], type: 'in-app' })) || [];
            if (!liste.length) return yanit(false, 'yok'); // mağaza hesabı/ürün yok: çökme yok
            bekleyenIstek[m.sku] = m.id;
            await Iap.requestPurchase({ request: { google: { skus: [m.sku] }, apple: { sku: m.sku } }, type: 'in-app' });
            // sonuç satinAlmaGeldi / satinAlmaHata ile gelir
            setTimeout(() => { if (bekleyenIstek[m.sku] === m.id) { delete bekleyenIstek[m.sku]; gonder({ id: m.id, ok: false, hata: 'ag' }); } }, 180000);
          } catch (e) { delete bekleyenIstek[m.sku]; yanit(false, hataKodu(e)); }
          return;
        }
        case 'geriYukle': {
          try {
            await iapAc();
            const liste = (await Iap.getAvailablePurchases()) || [];
            const skular = liste.map((p) => p.productId || p.id).filter((s) => urunTanim[s] && !urunTanim[s].tuketilebilir);
            yanit(true, { skular: Array.from(new Set(skular)) });
          } catch (e) { yanit(false, hataKodu(e)); }
          return;
        }
        default: return;
      }
    } catch { yanit(false, 'bilinmiyor'); }
  }

  return {
    mesaj: (veri) => { try { isle(JSON.parse(veri)); } catch { /* geçersiz mesaj */ } },
    acilis: () => { reklamBaslat(); acilisTara(); },
  };
}
