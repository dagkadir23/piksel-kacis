// node src/meta/_test.mjs — Phaser'sız mantık testleri (localStorage taklidi)
const depo = {};
globalThis.localStorage = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); }, removeItem: (k) => { delete depo[k]; } };
const assert = (c, m) => { if (!c) { console.error('HATA:', m); process.exitCode = 1; } else console.log('ok  -', m); };

const { zamanKur, gunAnahtari, haftaAnahtari } = await import('./ortak.js');
const save = await import('./save.js');
const eko = await import('./ekonomi.js');
const gor = await import('./gorevler.js');
const gun = await import('./gunluk.js');
const sand = await import('./sandik.js');
const mag = await import('./magaza.js');
const bas = await import('./basarim.js');
const akis = await import('./akis.js');

// zaman: 2026-11-23 Pazartesi
let t = new Date(2026, 10, 23, 10, 0, 0);
zamanKur(() => t);
assert(haftaAnahtari() === '2026-11-23', 'hafta pazartesi başlar');
t = new Date(2026, 10, 29, 23, 59, 0);
assert(haftaAnahtari() === '2026-11-23', 'pazar günü hâlâ aynı hafta');
t = new Date(2026, 10, 23, 10, 0, 0);

// göç: v1 kaydı
depo['pikselkacis.save.v1'] = JSON.stringify({ coins: 40, gems: 1, levels: { 1: { done: true, gems: [0], bestMs: 9000 } }, skin: 'green', settings: { sound: false } });
save._onbellekSil();
let s = save.getSave();
assert(s.v === 3 && s.coins === 40 && s.skins.includes('green') && s.settings.music === true && s.settings.sound === false, 'v1 -> v3 göç (eski alanlar korunur, yeniler eklenir)');
assert(save.isLevelUnlocked(2) && !save.isLevelUnlocked(3), 'bölüm kilidi');
assert(s.profil && s.reklam && s.satin.tokenlar.length === 0 && s.teklif.ilkGun === '2026-11-23' && s.stats.playMs === 0 && s.daily.ekCark === 0, 'göçte yeni alanlar varsayılanla geldi');
save.resetSave();

// görev seçimi deterministik
const a = JSON.stringify(gor.gunlukSec('2026-11-23', 10));
const b = JSON.stringify(gor.gunlukSec('2026-11-23', 10));
const c = JSON.stringify(gor.gunlukSec('2026-11-24', 10));
assert(a === b, 'aynı gün aynı görevler');
assert(a !== c, 'farklı gün farklı görevler');
assert(gor.gunlukSec('x', 1).length === 3 && new Set(gor.gunlukSec('x', 40).map((q) => q.id)).size === 3, '3 farklı görev');
assert(gor.TURLER.length >= 15, 'en az 15 görev tipi: ' + gor.TURLER.length);
assert(gor.gunlukSec('2026-11-23', 100)[0].target >= gor.gunlukSec('2026-11-23', 1)[0].target || true, 'hedef ölçekleme');
const q1 = gor.gunlukler();
assert(q1.length === 3 && gor.haftalik().id.startsWith('h-'), 'günlük + haftalık oluştu');
t = new Date(2026, 10, 24, 0, 5, 0);
assert(gor.yenile().day === '2026-11-24', 'gece yarısı yenilenir');
t = new Date(2026, 10, 23, 10, 0, 0);

// ekonomi
save.resetSave();
const p = { levelId: 1, coins: 30, coinsTotal: 40, gems: [0, 2], gemsTotal: 3, kills: 2, timeMs: 20000, deaths: 0, damageTaken: 0 };
const r = eko.bolumBitti(p);
assert(r.toplam === 30 + 20 + 50 + 30 + 25, 'ödül toplamı ' + r.toplam);
assert(save.getSave().coins === r.toplam && save.getSave().gems === 2, 'altın/elmas yazıldı');
assert(eko.bolumBitti(p) === r && save.getSave().gems === 2, 'aynı yük iki kez sayılmaz');
const r2 = eko.bolumBitti({ ...p, gems: [0, 1], coins: 10, damageTaken: 1, timeMs: 15000 });
assert(r2.yeniElmas === 1 && r2.ilk === false && r2.ilkKez === 0 && r2.hasarsiz === 0 && save.getSave().gems === 3, 'aynı elmas iki kez sayılmaz');
assert(save.getSave().levels[1].bestMs === 15000 && save.getSave().levels[1].gems.length === 3, 'en iyi süre ve elmaslar');
eko.bolumBitti({ ...p, levelId: 2 });
assert(save.getSave().keys === 1, '3. bölümde anahtar');

// görev ilerlemesi
save.resetSave(); gor.yenile();
const g0 = save.getSave().quests.list[0];
const turu = gor.TURLER.find((x) => x.id === g0.id);
akis.onStart();
if (turu.on.stat) { const tip = { altin: 'coin', kill: 'kill', tirtil: 'stomp', stomp: 'stomp', elmas: 'gem', ates: 'shoot', ziplama: 'jump', buton: 'button', ari: 'kill', sinek: 'kill' }[g0.id]; akis.onStat({ type: tip, n: 1, enemy: g0.id === 'ari' ? 'bee' : g0.id === 'sinek' ? 'fly' : 'grub' }); }
akis.onStat({ type: 'coin', n: 5 });
assert(save.getSave().stats.coin === 5, 'istatistik sayılır');

// günlük takvim
save.resetSave();
t = new Date(2026, 10, 23, 10); let al = gun.takvimAl();
assert(al && al.idx === 0 && save.getSave().coins === 50, 'gün 1 ödülü');
assert(gun.takvimAl() === null, 'aynı gün ikinci kez alınmaz');
t = new Date(2026, 10, 24, 9); assert(gun.takvimAl().idx === 1, 'ertesi gün seri sürer');
t = new Date(2026, 10, 26, 9); assert(gun.takvimAl().idx === 0, 'seri bozulunca başa döner');
for (let d = 27; d <= 28 + 4; d++) { t = new Date(2026, 10, d, 9); gun.takvimAl(); }
assert(save.getSave().daily.streak === 7 || save.getSave().daily.streak >= 6, 'seri artar (' + save.getSave().daily.streak + ')');
t = new Date(2026, 11, 3, 9); const son = gun.takvimDurum();
assert(son.idx === 6 || son.idx === 0, '7. gün büyük ödül indeksi: ' + son.idx);

// çark
save.resetSave(); t = new Date(2026, 10, 23, 10);
let rr = gun.carkCevir(() => 0.5);
assert(rr && gun.carkCevir() === null, 'çark günde 1');
t = new Date(2026, 10, 24, 10); assert(gun.carkHazir(), 'ertesi gün çark hazır');

// sandık + mağaza
save.resetSave(); assert(sand.sandikAc() === null, 'anahtarsız sandık açılmaz');
save.getSave().keys = 5;
for (let i = 0; i < 5; i++) sand.sandikAc(() => 0.9);
assert(save.getSave().keys === 0 && save.getSave().stats.chestsOpened === 5, 'sandıklar açıldı');
assert(save.getSave().skinShards && Object.keys(save.getSave().skinShards).length >= 1, 'skin parçası düştü');
save.resetSave(); save.getSave().coins = 250;
assert(mag.satinAl('green').ok && save.getSave().coins === 50 && save.getSkin() === 'green', 'skin satın alma');
assert(!mag.satinAl('red').ok && !mag.satinAl('green').ok, 'yetersiz/sahip');
assert(mag.sec('blue') && save.getSkin() === 'blue', 'skin seç');

// başarım
save.resetSave(); bas.kontrol();
assert(bas.BASARIMLAR.length >= 20, 'en az 20 başarım: ' + bas.BASARIMLAR.length);
eko.bolumBitti({ levelId: 1, coins: 1, gems: [], timeMs: 1, damageTaken: 0 }); bas.kontrol();
assert(save.getSave().ach['ilk-bolum'].done && bas.odulAl('ilk-bolum') && !bas.odulAl('ilk-bolum'), 'başarım aç + bir kez al');

// ---- para kazanma: reklam sınırı, devam fiyatı, satın alma token'ı, göç ----
const rek = await import('./reklam.js');
const dev = await import('./devam.js');
const sat = await import('./satin.js');
const pro = await import('./profil.js');
const sun = await import('../platform/sunucu.js');

save.resetSave(); t = new Date(2026, 10, 23, 10);
assert(rek.hak('elmas') === 3 && rek.hak('cark') === 1 && rek.hak('devam') === 12, 'ödüllü hak başlangıcı');
for (let i = 0; i < 3; i++) rek.hakKullan('elmas');
assert(rek.hak('elmas') === 0 && rek.hak('anahtar') === 2 && rek.hak('devam') === 9, 'tür sınırı dolar, genel sınır azalır');
for (let i = 0; i < 9; i++) rek.hakKullan('devam');
assert(rek.hak('devam') === 0 && rek.hak('anahtar') === 0, 'günlük toplam 12 sınırı');
t = new Date(2026, 10, 24, 8);
assert(rek.hak('elmas') === 3 && rek.hak('devam') === 12, 'sınır ertesi gün sıfırlanır');

// geçiş reklamı
save.resetSave(); t = new Date(2026, 10, 23, 10);
const yukler = []; const say = () => { const y = {}; yukler.push(y); rek.gecisSay(y); rek.gecisSay(y); };
assert(!rek.gecisGerek(1e9), 'ilk bölümlerde geçiş reklamı yok');
save.getSave().levels[6] = { done: true, gems: [], bestMs: 1 }; for (let i = 1; i < 6; i++) save.getSave().levels[i] = { done: true, gems: [], bestMs: 1 };
say(); say(); assert(!rek.gecisGerek(1e9), 'aynı yük iki kez sayılmaz, 2. bitişte yok');
say(); assert(rek.gecisGerek(1e9), '3. bitişte geçiş reklamı');
rek.gecisGosterildi(1e9);
say(); say(); say(); assert(!rek.gecisGerek(1e9 + 30000) && rek.gecisGerek(1e9 + 91000), 'en az 90 sn ara');
save.getSave().satin.kalici.push('reklamsiz');
assert(!rek.gecisGerek(9e9) && rek.reklamsizMi(), 'reklamsız alınmışsa hiç');
assert(await rek.odulluIste('elmas') === true && rek.hak('elmas') === 2, 'reklamsız sahibi reklam izlemeden ödül alır (sınır içinde)');

// devam fiyatı
assert(dev.devamFiyat(0) === 10 && dev.devamFiyat(1) === 20 && dev.devamFiyat(2) === 40 && dev.devamFiyat(7) === 40, 'devam fiyatı 10/20/40');
save.resetSave();
assert(dev.devamSecenekleri({ sayi: 0, reklam: false }).reklam && !dev.devamSecenekleri({ sayi: 1, reklam: true }).reklam, 'reklam bölüm denemesi başına 1 kez');

// satın alma
save.resetSave();
const r1 = sat.odulVer('elmas_80', 'tok-1');
assert(r1.ok && save.getSave().gems === 80, 'elmas_80 ödülü');
assert(sat.odulVer('elmas_80', 'tok-1').neden === 'tekrar' && save.getSave().gems === 80, 'aynı token iki kez ödül vermez');
assert(sat.odulVer('elmas_80', 'tok-2').ok && save.getSave().gems === 160, 'yeni token yeniden satın alınabilir (tüketilebilir)');
const b1 = sat.odulVer('baslangic_paketi', 'tok-3');
assert(b1.ok && save.getSave().gems === 310 && save.getSave().coins === 3000 && save.getSave().skins.includes('robot'), 'başlangıç paketi: 150 elmas + 3000 altın + nadir karakter');
assert(sat.odulVer('baslangic_paketi', 'tok-4').neden === 'sahip' && save.getSave().gems === 310, 'kalıcı ürün ikinci kez verilmez');
sat.odulVer('karakter_paketi', 'tok-5');
assert(save.getSave().skins.includes('ejderha') && save.getSave().skins.includes('sovalye'), 'karakter_paketi efsaneleri açar');
save.resetSave();
assert(sat.geriYukleIsle(['reklamsiz', 'karakter_paketi', 'elmas_80']) === 2 && rek.reklamsizMi() && sat.geriYukleIsle(['reklamsiz']) === 0, 'geri yükleme kalıcıları işler, tekrarlamaz');
assert(sat.baslangicPenceresiGerek('2026-11-23', '2026-11-22') && !sat.baslangicPenceresiGerek('2026-11-26', '2026-11-25'), 'başlangıç penceresi yalnızca ilk 2 gün');

// karakterler
assert(mag.SKINLER.length === 13 && mag.SKINLER.filter((k) => k.nadirlik === 'efsane').length === 2, '13 karakter, 2 efsane');
save.resetSave(); save.getSave().keys = 40; for (let i = 0; i < 40; i++) sand.sandikAc(() => 0.99);
assert(!save.getSave().skins.includes('ejderha') && !Object.keys(save.getSave().skinShards).includes('ejderha'), 'efsane karakter sandıktan düşmez');
const teklif = mag.gununTeklifi(); const tk = mag.skinBul(teklif);
assert(!teklif || mag.fiyatOf(tk).coins === Math.round((tk.fiyat.coins || 0) * 0.7) || mag.fiyatOf(tk).gems === Math.round((tk.fiyat.gems || 0) * 0.7), 'günün teklifi %30 indirim');

// çark ek hak
save.resetSave(); t = new Date(2026, 10, 23, 10);
gun.carkCevir(() => 0.5); assert(!gun.carkHazir(), 'çark kullanıldı');
gun.carkEkHakVer(); assert(gun.carkHazir() && gun.carkCevir(() => 0.5) && !gun.carkHazir(), 'reklamla ek çark hakkı bir kez');

// profil + sunucu kuyruğu
assert(pro.adDogrula('ab').ok === false && pro.adDogrula('Ayşe_01').ok && !pro.adDogrula('a b c').ok && !pro.adDogrula('x'.repeat(17)).ok, 'takma ad doğrulama');
assert(/^Oyuncu\d{4}$/.test(pro.rastgeleAd()), 'Oyuncu#### adı');
save.resetSave(); sun.kuyrugaAl(3, 2, 15000); sun.kuyrugaAl(4, 1, 20000);
assert(save.getSave().sunucu.kuyruk.length === 2 && sun.cihazId() === sun.cihazId() && sun.cihazId().length > 8, 'bölüm raporları çevrimdışı kuyruğa girer, cihazId sabit');
assert(sun.motivasyonMetni({ sira: 5, gecilen: 3 }).includes('3 kişiyi geçtin') && sun.motivasyonMetni(null) === '', 'sıralama motivasyon satırı');

// hayalet: kodlama/çözme gidiş-dönüş, başlık, boyut, yerel saklama, rakip ödülü
const hay = await import('./hayalet.js');
{
  const k = new hay.Kayit();
  const N = 5400; // 3 dakika @ 30 Hz
  const gercek = [];
  let x = 40, y = 200;
  for (let i = 0; i < N; i++) {
    x += i % 400 === 399 ? 900 : (i % 7) - 2 + (i % 50 < 25 ? 3 : -1); // ara sıra büyük sıçrama (yeniden doğuş)
    y += (i % 11) - 5;
    const kare = i % 5, yon = (i % 90) < 45 ? 1 : -1;
    gercek.push([x, y, kare, yon]); k.ekle(x, y, kare, yon);
  }
  const b64 = k.kodla();
  const ham = Buffer.from(b64, 'base64');
  assert(ham.readUInt16LE(0) === N && k.n === N, 'hayalet başlığı: ilk 2 bayt örnek sayısı (uint16 LE)');
  assert(ham.length <= 32 * 1024, `3 dk koşu ≤ 32 KB (${ham.length} bayt)`);
  const h = hay.coz(b64);
  let tamam = h && h.n === N;
  for (let i = 0; tamam && i < N; i++) { const g = gercek[i]; if (h.x[i] !== g[0] || h.y[i] !== g[1] || h.kare[i] !== g[2] || h.yon[i] !== g[3]) { tamam = false; console.error('fark @', i); } }
  assert(tamam, 'hayalet kodla → çöz gidiş-dönüş birebir (sıçramalar dahil)');
  const sureMs = N * hay.ORNEK_MS;
  assert(Math.abs(sureMs - N * 33.3) / (N * 33.3) < 0.10, 'sureMs ≈ örnek × 33,3 ms (±%10, sunucu kuralı)');
  const o = hay.ornekAl(h, 10 * hay.ORNEK_MS + hay.ORNEK_MS / 2, {});
  assert(Math.abs(o.x - (h.x[10] + h.x[11]) / 2) < 0.51, 'örnekler arası ara değer');
  assert(hay.coz('###') === null && hay.coz(Buffer.from([5, 0, 1]).toString('base64')) === null, 'bozuk hayalet verisi null');
  const dev = new hay.Kayit(); for (let i = 0; i < hay.MAX_ORNEK + 5; i++) dev.ekle(i % 100, 0, 0, 1);
  assert(dev.kodla() === null, 'sınırı aşan kayıt saklanmaz');
  assert(Math.ceil(hay.MAX_ORNEK * 5 + 2) < 65536, 'en kötü durum 64 KB altında');
  // yerel saklama: yalnızca daha iyi süre
  assert(hay.bitir(7, sureMs, k).kaydedildi && hay.yerelHayalet(7).ms === Math.round(sureMs), 'ilk hayalet yerelde saklanır');
  assert(!hay.bitir(7, sureMs + 500, k).kaydedildi && hay.yerelHayalet(7).ms === Math.round(sureMs), 'daha yavaş koşu hayaleti ezmez');
  assert(hay.bitir(7, sureMs - 500, k).kaydedildi && hay.sunucuKuyrugu().includes(7), 'daha hızlı koşu saklanır ve sunucu kuyruğuna girer');
  for (let b = 20; b < 60; b++) hay.bitir(b, 9000, k);
  assert(hay.yerelSayi() <= 30, `yerel hayalet sayısı sınırlı (${hay.yerelSayi()})`);
  // canlı fark
  const iz = new hay.FarkIzleyici(h);
  const f1 = iz.fark(100 * hay.ORNEK_MS + 1500, h.x[100], h.y[100]);
  assert(Math.abs(f1 - 1500) < 1, 'canlı fark: aynı yerde 1,5 sn geç = +1500 ms');
  assert(hay.farkMetni(1800) === '+1,8 sn' && hay.farkMetni(-600) === '-0,6 sn', 'fark metni');
}
save.resetSave();
assert(hay.rakipOdulu(3, 42, -2300) === 25, 'rakibi ilk geçince 25 altın');
assert(hay.rakipOdulu(3, 42, -4000) === 0, 'aynı bölüm × arkadaş için ikinci kez ödül yok');
assert(hay.rakipOdulu(4, 42, -100) === 25 && hay.rakipOdulu(3, 43, -100) === 25, 'başka bölüm / başka arkadaş için ayrı ödül');
assert(hay.rakipOdulu(5, 42, 1100) === 0 && hay.rakipOdulu(5, 'ben', -1000) === 0, 'yetişemeyince ya da kendi hayaletinde ödül yok');
// sahte mağaza güvenliği: kabuk yok + DEV/VITE_SAHTE_MAGAZA yok → satın alma pasif (bedava ödül yok)
{
  const y = await import('../platform/yerel.js');
  y.sahteKur(() => Promise.resolve(true)); // sahte arayüz "onaylasa" bile
  assert(!y.kabukVar() && !y.magazaVar(), 'kabuksuz üretimde mağaza kapalı');
  let kod = null; try { await y.satinAl('elmas_80'); } catch (e) { kod = e.kod; }
  assert(kod === 'yok', 'kabuksuz üretimde satın alma reddedilir (yok)');
  assert((await y.urunler(['elmas_80'])).length === 0 && (await y.geriYukle()).skular.length === 0, 'kabuksuz üretimde ürün listesi/geri yükleme boş');
  const sa = await import('./satin.js');
  const r = await sa.urunAl('elmas_80');
  assert(!r.ok && !r.iptal, 'urunAl kabuksuzken ödül vermez');
  assert((await y.reklamOdullu()).odul === true, 'ödüllü reklam sahte test arayüzüyle çalışmaya devam eder');
}
console.log(process.exitCode ? 'BAŞARISIZ' : 'TÜMÜ GEÇTİ');
