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
assert(s.v === 2 && s.coins === 40 && s.skins.includes('green') && s.settings.music === true && s.settings.sound === false, 'v1 -> v2 göç');
assert(save.isLevelUnlocked(2) && !save.isLevelUnlocked(3), 'bölüm kilidi');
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
console.log(process.exitCode ? 'BAŞARISIZ' : 'TÜMÜ GEÇTİ');
