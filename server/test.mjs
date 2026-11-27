// Uçtan uca test: node server/test.mjs   (PHP yerleşik sunucusunu kendisi başlatır)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = dirname(fileURLToPath(import.meta.url));
let hata = 0, sayi = 0;
const ok = (kosul, ad, ek) => { sayi++; if (!kosul) { hata++; console.log('  BASARISIZ:', ad, ek ?? ''); } };

function baslat(port, env) {
  const veri = mkdtempSync(join(tmpdir(), 'piksel-test-'));
  const p = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', join(kok, 'public'), join(kok, 'public', 'index.php')],
    { env: { ...process.env, PIKSEL_VERI: veri, ...env }, stdio: 'ignore' });
  return { p, veri, taban: `http://127.0.0.1:${port}/api` };
}
async function bekle(taban) {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(taban + '/saglik'); if (r.ok) return; } catch {} await new Promise(r => setTimeout(r, 100)); }
  throw new Error('sunucu açılmadı');
}
const istemci = (taban) => async (yol, { yontem = 'GET', govde, token } = {}) => {
  const r = await fetch(taban + yol, { method: yontem, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: govde ? JSON.stringify(govde) : undefined });
  return { s: r.status, j: await r.json().catch(() => null) };
};
const hayaletVeri = (n) => { const b = Buffer.alloc(2 + n, 7); b.writeUInt16LE(n, 0); return b.toString('base64'); };

const S = baslat(8099, { PIKSEL_KAYIT_LIMIT: '100' });
const S2 = baslat(8098, {});
try {
  await bekle(S.taban); await bekle(S2.taban);
  const api = istemci(S.taban);
  const kayit = async (cihaz, ad, karakter = 'kedi') => (await api('/kayit', { yontem: 'POST', govde: { cihazId: cihaz, ad, karakter } }));

  console.log('Kayıt');
  const a = await kayit('cihaz-aaaaaaaa', 'Ayşe_01');
  ok(a.s === 200 && a.j.token && a.j.ad === 'Ayşe_01' && /^[A-HJ-NP-Z2-9]{6}$/.test(a.j.arkadasKodu), 'kayit', JSON.stringify(a));
  const a2 = await kayit('cihaz-aaaaaaaa', 'Baska');
  ok(a2.j.oyuncuId === a.j.oyuncuId && a2.j.ad === 'Ayşe_01' && a2.j.token !== a.j.token && a2.j.mevcut, 'ayni cihaz ayni hesap');
  const aTok = a2.j.token;
  const k1 = await kayit('cihaz-bbbbbbbb', 'AYŞE_01');
  ok(k1.j.ad.startsWith('Oyuncu') && k1.j.adDegisti && k1.j.adSebep === 'ad-alinmis', 'alinmis ad -> Oyuncu####', JSON.stringify(k1.j));
  const k2 = await kayit('cihaz-cccccccc', 'siktir_git');
  ok(k2.j.ad.startsWith('Oyuncu') && k2.j.adSebep === 'kufur', 'kufur kayitta', JSON.stringify(k2.j));
  const k3 = await kayit('cihaz-dddddddd', 'a!');
  ok(k3.j.adSebep === 'ad-gecersiz', 'gecersiz ad');
  const ti = await kayit('cihaz-eeeeeeee', 'ISIK');
  const ti2 = await kayit('cihaz-ffffffff', 'ısık');
  ok(ti.j.ad === 'ISIK' && ti2.j.ad.startsWith('Oyuncu'), 'I/ı/i benzersizlik');

  console.log('Profil / ad');
  let r = await api('/profil', { yontem: 'POST', token: aTok, govde: { ad: 'Mehmet' } });
  ok(r.s === 200 && r.j.profil.ad === 'Mehmet' && r.j.profil.arkadasKodu === a.j.arkadasKodu, 'ad degistir', JSON.stringify(r));
  r = await api('/profil', { yontem: 'POST', token: aTok, govde: { ad: 'isik' } });
  ok(r.s === 409 && r.j.hata === 'ad-alinmis', 'alinmis ad 409');
  r = await api('/profil', { yontem: 'POST', token: aTok, govde: { ad: 'amk' } });
  ok(r.s === 400 && r.j.hata === 'kufur', 'kufur 400', JSON.stringify(r));
  r = await api('/profil', { yontem: 'POST', token: aTok, govde: { ad: 'x y' } });
  ok(r.s === 400 && r.j.hata === 'ad-gecersiz', 'gecersiz ad 400');
  r = await api('/profil', { yontem: 'POST', token: aTok, govde: { karakter: 'robot' } });
  ok(r.s === 200 && r.j.profil.karakter === 'robot', 'karakter');
  r = await api('/profil/' + a.j.oyuncuId);
  ok(r.s === 200 && r.j.profil.ad === 'Mehmet' && r.j.profil.arkadasKodu, 'acik profil');
  r = await api('/profil/999999');
  ok(r.s === 404, 'profil yok 404');

  console.log('401');
  r = await api('/bolum', { yontem: 'POST', govde: { bolum: 1, yildiz: 1, sureMs: 9000 } });
  ok(r.s === 401, 'token yok 401');
  r = await api('/bolum', { yontem: 'POST', token: 'a'.repeat(64), govde: { bolum: 1, yildiz: 1, sureMs: 9000 } });
  ok(r.s === 401, 'yanlis token 401');
  r = await api('/profil', { yontem: 'POST', govde: { ad: 'abc' } });
  ok(r.s === 401, 'profil token yok 401');

  console.log('Bölüm');
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 2, yildiz: 1, sureMs: 20000 } });
  ok(r.s === 400 && r.j.hata === 'bolum-atlama', 'sira atlama reddi', JSON.stringify(r));
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 3, sureMs: 3000 } });
  ok(r.s === 400 && r.j.hata === 'sure-kisa', 'kisa sure reddi');
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 4, sureMs: 20000 } });
  ok(r.s === 400, 'yildiz>3 red');
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 151, yildiz: 1, sureMs: 20000 } });
  ok(r.s === 400, 'bolum>150 red');
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 2, sureMs: 30000 } });
  ok(r.s === 200 && r.j.enIleriBolum === 1 && r.j.yildiz === 2 && r.j.sira === 1, 'bolum 1', JSON.stringify(r));
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 3, sureMs: 25000 } });
  ok(r.j.yildiz === 3, 'en iyi yildiz tutulur', JSON.stringify(r));
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 1, sureMs: 40000 } });
  ok(r.j.yildiz === 3, 'dusuk yildiz toplami dusurmez');
  r = await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 2, yildiz: 1, sureMs: 20000 } });
  ok(r.s === 200 && r.j.enIleriBolum === 2 && r.j.yildiz === 4, 'bolum 2', JSON.stringify(r));

  console.log('Sıralama');
  const b = (await kayit('cihaz-gggggggg', 'Veli')).j;
  const c = (await kayit('cihaz-hhhhhhhh', 'Zeynep')).j;
  await api('/bolum', { yontem: 'POST', token: b.token, govde: { bolum: 1, yildiz: 3, sureMs: 20000 } });
  await api('/bolum', { yontem: 'POST', token: b.token, govde: { bolum: 2, yildiz: 3, sureMs: 20000 } });
  await api('/bolum', { yontem: 'POST', token: b.token, govde: { bolum: 3, yildiz: 3, sureMs: 20000 } });
  await api('/bolum', { yontem: 'POST', token: c.token, govde: { bolum: 1, yildiz: 3, sureMs: 20000 } });
  r = await api('/siralama?tur=ilerleme&limit=10', { token: c.token });
  ok(r.s === 200 && r.j.liste.map(x => x.ad).join() === 'Veli,Mehmet,Zeynep' && r.j.ben.sira === 3 && r.j.liste[0].sira === 1, 'ilerleme sirasi', JSON.stringify(r.j));
  r = await api('/siralama?tur=yildiz', { token: c.token });
  ok(r.j.liste.map(x => x.ad).join() === 'Veli,Mehmet,Zeynep' && r.j.ben.sira === 3, 'yildiz sirasi', JSON.stringify(r.j));
  r = await api('/siralama?tur=yildiz&limit=1');
  ok(r.s === 200 && r.j.liste.length === 1 && r.j.ben === null, 'tokensiz siralama ben=null');
  r = await api('/siralama?tur=xx');
  ok(r.s === 400, 'gecersiz tur');
  r = await api('/profil/' + c.oyuncuId);
  ok(r.j.profil.sira === 3, 'profil sira');

  console.log('Arkadaş');
  r = await api('/arkadas/ekle', { yontem: 'POST', token: aTok, govde: { kod: b.arkadasKodu } });
  ok(r.s === 200 && r.j.durum === 'gonderildi', 'istek gonder', JSON.stringify(r));
  r = await api('/arkadas/ekle', { yontem: 'POST', token: aTok, govde: { kod: a.j.arkadasKodu } });
  ok(r.s === 400 && r.j.hata === 'kendi-kodun', 'kendini ekleme');
  r = await api('/arkadas/ekle', { yontem: 'POST', token: aTok, govde: { kod: 'AAAAAA' } });
  ok(r.s === 404, 'kod bulunamadi');
  r = await api('/arkadas', { token: b.token });
  ok(r.j.gelen.length === 1 && r.j.gelen[0].ad === 'Mehmet' && r.j.arkadaslar.length === 0, 'gelen istek', JSON.stringify(r.j));
  r = await api('/arkadas/yanit', { yontem: 'POST', token: b.token, govde: { oyuncuId: a.j.oyuncuId, kabul: true } });
  ok(r.j.ok === true, 'kabul');
  r = await api('/arkadas/ekle', { yontem: 'POST', token: b.token, govde: { ad: 'mehmet' } });
  ok(r.j.durum === 'zaten-arkadas', 'zaten arkadas');
  // karşılıklı kabul: Zeynep <-> Mehmet
  await api('/arkadas/ekle', { yontem: 'POST', token: c.token, govde: { ad: 'Mehmet' } });
  r = await api('/arkadas/ekle', { yontem: 'POST', token: aTok, govde: { kod: c.arkadasKodu } });
  ok(r.j.durum === 'karsilikli-kabul', 'karsilikli kabul', JSON.stringify(r));
  // ret
  const d = (await kayit('cihaz-iiiiiiii', 'Deniz')).j;
  await api('/arkadas/ekle', { yontem: 'POST', token: d.token, govde: { kod: b.arkadasKodu } });
  r = await api('/arkadas/yanit', { yontem: 'POST', token: b.token, govde: { oyuncuId: d.oyuncuId, kabul: false } });
  r = await api('/arkadas', { token: b.token });
  ok(r.j.gelen.length === 0 && r.j.arkadaslar.length === 1, 'ret');
  r = await api('/arkadas', { token: aTok });
  ok(r.j.arkadaslar.length === 2, 'Mehmet 2 arkadas');
  r = await api('/siralama?tur=ilerleme&kapsam=arkadas', { token: aTok });
  ok(r.j.liste.map(x => x.ad).join() === 'Veli,Mehmet,Zeynep' && r.j.ben.sira === 2, 'arkadas siralamasi', JSON.stringify(r.j));
  r = await api('/siralama?kapsam=arkadas');
  ok(r.s === 401, 'arkadas siralama token ister');
  r = await api('/siralama?tur=ilerleme&kapsam=arkadas', { token: d.token });
  ok(r.j.liste.length === 0 && r.j.ben.sira === null, 'arkadassiz kapsam', JSON.stringify(r.j));

  console.log('Hayalet');
  // Zeynep (c) bölüm 1: 20000 ms rekor; Mehmet bölüm 1 en iyi 25000 -> Mehmet 20 sn hayaleti ile Zeynep'i geçmeyecek, 19 sn ile geçecek
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 1, sureMs: 20000, veri: hayaletVeri(600) } });
  ok(r.j.kaydedildi === true, 'hayalet kaydet', JSON.stringify(r));
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 1, sureMs: 20000, veri: hayaletVeri(500) } });
  ok(r.s === 400 && r.j.hata === 'sure-tutarsiz', 'sure-ornek tutarsiz');
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 3, sureMs: 20000, veri: hayaletVeri(600) } });
  ok(r.s === 400 && r.j.hata === 'bolum-tamamlanmadi', 'tamamlanmamis bolum');
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 1, sureMs: 20000, veri: '***' } });
  ok(r.s === 400, 'bozuk base64');
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 1, sureMs: 20000, veri: 'A'.repeat(100000) } });
  ok(r.s === 413, 'cok buyuk govde');
  r = await api('/hayalet', { yontem: 'POST', token: c.token, govde: { bolum: 1, sureMs: 22000, veri: hayaletVeri(660) } });
  ok(r.j.kaydedildi === false, 'daha kotu kaydedilmez');
  // Mehmet: bolum 1 en iyi 25000; once 24000 hayalet (Zeynep 20000'in altinda degil -> olay yok)
  await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 3, sureMs: 24000 } });
  r = await api('/hayalet', { yontem: 'POST', token: aTok, govde: { bolum: 1, sureMs: 24000, veri: hayaletVeri(720) } });
  ok(r.j.kaydedildi === true, 'Mehmet hayalet');
  r = await api('/arkadas', { token: c.token });
  ok(r.j.olaylar.length === 0, 'rekor kirilmadi olay yok');
  await api('/bolum', { yontem: 'POST', token: aTok, govde: { bolum: 1, yildiz: 3, sureMs: 18000 } });
  r = await api('/hayalet', { yontem: 'POST', token: aTok, govde: { bolum: 1, sureMs: 18000, veri: hayaletVeri(540) } });
  ok(r.j.kaydedildi === true, 'Mehmet rekor');
  r = await api('/arkadas', { token: c.token });
  ok(r.j.olaylar.length === 1 && r.j.olaylar[0].tur === 'rekor-kirildi' && r.j.olaylar[0].ad === 'Mehmet' && r.j.olaylar[0].bolum === 1 && r.j.olaylar[0].sureMs === 18000, 'rekor-kirildi olayi', JSON.stringify(r.j.olaylar));
  r = await api('/arkadas', { token: b.token });
  ok(r.j.olaylar.length === 0, 'olay yalniz gecilen arkadasa');
  r = await api('/hayalet/' + a.j.oyuncuId + '/1', { token: c.token });
  ok(r.s === 200 && r.j.sureMs === 18000 && r.j.veri === hayaletVeri(540) && r.j.ad === 'Mehmet', 'arkadas hayaleti getir', JSON.stringify(r).slice(0, 200));
  r = await api('/hayalet/' + a.j.oyuncuId + '/1', { token: d.token });
  ok(r.s === 403, 'arkadas olmayan 403');
  r = await api('/hayalet/' + a.j.oyuncuId + '/9', { token: aTok });
  ok(r.s === 404, 'hayalet yok 404');
  r = await api('/hayalet/arkadaslar/1', { token: c.token });
  ok(r.j.liste.length === 1 && r.j.liste[0].ad === 'Mehmet', 'arkadas hayalet listesi', JSON.stringify(r.j));
  r = await api('/hayalet/arkadaslar/1', { token: aTok });
  ok(r.j.liste.length === 1 && r.j.liste[0].ad === 'Zeynep', 'Mehmet icin liste');
  r = await api('/arkadas/sil', { yontem: 'POST', token: aTok, govde: { oyuncuId: c.oyuncuId } });
  r = await api('/hayalet/' + c.oyuncuId + '/1', { token: aTok });
  ok(r.s === 403, 'silinince erisim kalkar');

  console.log('İstek sınırı');
  const e = (await kayit('cihaz-jjjjjjjj', 'Sinirli')).j;
  let son = 0;
  for (let i = 0; i < 35; i++) son = (await api('/profil/' + e.oyuncuId + 'x'.repeat(0), { token: e.token })).s; // genel uçlar IP sınırına tabi değil (<120)
  ok(son === 200, 'genel uc sinirsiz degil');
  let kod429 = 0;
  for (let i = 0; i < 35; i++) { r = await api('/siralama?limit=1', { token: e.token }); if (r.s === 429) kod429++; }
  ok(kod429 >= 5 && r.j.hata === 'cok-istek', 'oyuncu basina dakikada 30', String(kod429));

  console.log('IP kayıt sınırı');
  const api2 = istemci(S2.taban);
  let kodlar = [];
  for (let i = 0; i < 11; i++) kodlar.push((await api2('/kayit', { yontem: 'POST', govde: { cihazId: 'cihaz-ip-' + i + 'xxxx', ad: 'Ip' + i + 'oyun' } })).s);
  ok(kodlar.slice(0, 10).every(s => s === 200) && kodlar[10] === 429, 'saatte 10 kayit', kodlar.join());

  console.log('Diğer');
  const o = await fetch(S.taban + '/kayit', { method: 'OPTIONS' });
  ok(o.status === 204 && o.headers.get('access-control-allow-origin') === '*', 'CORS');
  r = await api('/yok');
  ok(r.s === 404, '404');
} catch (err) {
  hata++; console.log('ISTISNA', err);
} finally {
  S.p.kill(); S2.p.kill();
  await new Promise(r => setTimeout(r, 300));
  for (const s of [S, S2]) try { rmSync(s.veri, { recursive: true, force: true }); } catch {}
}
console.log(`\n${sayi - hata}/${sayi} geçti`);
process.exit(hata ? 1 : 0);
