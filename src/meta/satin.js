// Gerçek para ürünleri (SKU) ve ödüllerin kayda işlenmesi. Aynı token ikinci kez ödül vermez.
import { getSave, writeSave } from './save.js';
import { odulUygula } from './ekonomi.js';
import { SKINLER } from './magaza.js';
import { satinAl as kopruSatinAl, geriYukle as kopruGeriYukle, hataMetni, bekleyenSatinAlmaDinle } from '../platform/yerel.js';
import { toast } from './ortak.js';

export const NADIR_BASLANGIC = ['robot', 'ninja', 'astronot', 'purple'];
export const URUNLER = [
  { sku: 'baslangic_paketi', ad: 'Başlangıç Paketi', tur: 'kalici', aciklama: '150 elmas + 3000 altın + 1 nadir karakter', odul: { gems: 150, coins: 3000 } },
  { sku: 'elmas_80', ad: '80 Elmas', tur: 'tuketilebilir', aciklama: 'Elmas paketi', odul: { gems: 80 } },
  { sku: 'elmas_250', ad: '250 Elmas', tur: 'tuketilebilir', aciklama: '%10 fazla', odul: { gems: 250 } },
  { sku: 'elmas_700', ad: '700 Elmas', tur: 'tuketilebilir', aciklama: '%25 fazla', odul: { gems: 700 } },
  { sku: 'altin_5000', ad: '5000 Altın', tur: 'tuketilebilir', aciklama: 'Altın paketi', odul: { coins: 5000 } },
  { sku: 'karakter_paketi', ad: 'Efsane Karakterler', tur: 'kalici', aciklama: 'Ejderha ve Şövalye karakterleri', odul: {} },
  { sku: 'reklamsiz', ad: 'Reklamsız', tur: 'kalici', aciklama: 'Geçiş reklamları kalkar, ödüllü teklifler reklamsız alınır', odul: {} },
];
export const SKULAR = URUNLER.map((u) => u.sku);
export const urunBul = (sku) => URUNLER.find((u) => u.sku === sku);
export const sahipKalici = (sku) => getSave().satin.kalici.includes(sku);

// Ödülü işler. Çözülür: { ok, neden?:'tekrar'|'sahip'|'bilinmiyor', ozet? }
export function odulVer(sku, token) {
  const u = urunBul(sku);
  if (!u) return { ok: false, neden: 'bilinmiyor' };
  const s = getSave();
  const t = token || `yerel-${Date.now()}`;
  if (s.satin.tokenlar.includes(t)) return { ok: false, neden: 'tekrar' };
  s.satin.tokenlar.push(t);
  if (s.satin.tokenlar.length > 300) s.satin.tokenlar.splice(0, s.satin.tokenlar.length - 300);
  if (u.tur === 'kalici' && s.satin.kalici.includes(sku)) { writeSave(); return { ok: false, neden: 'sahip' }; }
  const ozet = { ...u.odul };
  if (u.tur === 'kalici') s.satin.kalici.push(sku);
  if (u.odul.coins || u.odul.gems) odulUygula(u.odul);
  if (sku === 'baslangic_paketi') {
    const id = NADIR_BASLANGIC.find((k) => !s.skins.includes(k));
    if (id) { s.skins.push(id); ozet.karakter = id; } else { odulUygula({ gems: 60 }); ozet.gems += 60; }
  }
  if (sku === 'karakter_paketi') {
    ozet.karakterler = [];
    for (const k of SKINLER) if (k.nadirlik === 'efsane' && !s.skins.includes(k.id)) { s.skins.push(k.id); ozet.karakterler.push(k.id); }
  }
  writeSave();
  return { ok: true, ozet };
}
// Mağaza geri yükleme: sahip olunan kalıcı ürünleri kayda işler. Yeni işlenen sayısı döner.
export function geriYukleIsle(skular) {
  let n = 0;
  for (const sku of skular || []) {
    const u = urunBul(sku);
    if (u && u.tur === 'kalici' && !sahipKalici(sku) && odulVer(sku, `geri-${sku}`).ok) n++;
  }
  return n;
}
export function odulMetniOzet(ozet) {
  const p = [];
  if (ozet.gems) p.push(`${ozet.gems} elmas`);
  if (ozet.coins) p.push(`${ozet.coins} altın`);
  if (ozet.karakter) p.push('1 nadir karakter');
  if (ozet.karakterler?.length) p.push('efsane karakterler');
  return p.join(' + ');
}
// Başlangıç paketi: oyunun ilk 2 gününde ana menüde bir kez öne çıkar.
export function baslangicPenceresiGerek(bugunAnahtar, dunAnahtar) {
  const s = getSave();
  if (s.teklif.baslangicGosterildi || sahipKalici('baslangic_paketi')) return false;
  return bugunAnahtar === s.teklif.ilkGun || dunAnahtar === s.teklif.ilkGun;
}

// ---- köprüyle uçtan uca akış (arayüzden çağrılır) ----
// Çözülür: { ok, ozet? } | { ok:false, iptal?, neden?, hata? }
export async function urunAl(sku) {
  try {
    const r = await kopruSatinAl(sku);
    const o = odulVer(r.sku || sku, r.token);
    if (o.ok) return { ok: true, ozet: o.ozet };
    return { ok: false, neden: o.neden, hata: o.neden === 'sahip' ? 'Bu ürüne zaten sahipsin.' : 'Bu satın alma zaten işlenmişti.' };
  } catch (e) { return { ok: false, iptal: e.kod === 'iptal', hata: hataMetni(e.kod) }; }
}
export async function geriYukleAkis() {
  try {
    const r = await kopruGeriYukle();
    const n = geriYukleIsle(r.skular);
    return { ok: true, n, toplam: r.skular.length };
  } catch (e) { return { ok: false, hata: hataMetni(e.kod) }; }
}
// Uygulama açılışında yarım kalmış satın alma (kabuk bildirir): ödülü işle
bekleyenSatinAlmaDinle((d) => {
  const o = odulVer(d.sku, d.token);
  if (o.ok) toast(`Satın alma tamamlandı: ${odulMetniOzet(o.ozet)}`, 'icon-shop');
});
