// Tohumlu deterministik seviye üreticisi (kalıp tabanlı).
// Kullanım:  node scripts/seviye-uret.mjs [ilk=6] [son=150] [--seed N] [--kuru] [--sessiz]
//   --kuru: dosya yazma, sadece doğrula/özetle.   Aynı tohum + aynı AYAR = aynı seviyeler.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dogrula } from './seviye-dogrula.mjs';
import { KALIPLAR, KALIP } from './uretec/kaliplar.mjs';
import { ADLAR, DUNYA_IPUCU } from './uretec/ad-ipucu.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SATIR = 17;

// ===================== AYAR: buradan ayarlanır =====================
export const AYAR = {
  tohum: 20261127,
  deneme: 50,                         // geçersiz seviye için en çok yeniden üretme
  zemin: { min: 9, max: 14, baslangic: 13 },   // zemin yüzey satırı sınırları
  uzunluk: { d1: [140, 180], d6: [220, 300], finalCarpan: 1.0, chaseCarpan: 0.88, rahatCarpan: 0.92, maks: 300 },
  zorluk: {
    genel: 1.0,                        // tüm zorlukları ölçekler
    taban: 0.06, tavan: 0.95,
    dunyaIci: 0.3,                     // zorluk = (1-dunyaIci)*genelIlerleme + dunyaIci*dünyaİçiSıra  (testere dişi)
    rahat: 0.6, chase: 0.85, final: 1.2,
  },
  bosluk: { min: 2, dusuk: 3, yuksek: 5, mutlak: 5 },  // zorluğa göre en geniş boşluk (dj: PHYS maxDoubleGap 6, pay bırakılır)
  dusman: { yogunluk: 1.7 },          // 1 = varsayılan; kalıplardaki sayıları çarpar
  altin: { min: 44, max: 88 },
  kalp: { dinlenmeOlasilik: 0.55 },
  kontrol: { kisa: 1, orta: 2, uzun: 3 },     // uzunluğa göre K sayısı (<170, <240, >=240)
  dinlenmeAraligi: [5, 7],            // her N kalıpta bir dinlenme (zorlukla kısalır)
  sure: { carpan: 1.6, ekSn: 1.15, butonPay: 0.4, enAz: 30 },  // timeLimit = tahmin × 1.6; buton süresi koşu mesafesi × 1.4
  fizik: { kosu: 130 },
  chase: { hiz: [88, 112], gecikme: [2600, 1600] },
  sure_zamanli_dunya4_ek: true,       // dünya 4'te ek zamanlı bölümler
  imza: { sureTipi: 3 },
};

// ---------- yardımcılar ----------
const lerp = (a, b, t) => a + (b - a) * t;
const klip = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function karma(...n) { let h = 2166136261; for (const v of n) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; }

class Ctx {
  constructor(rng, d, dunya, A) {
    this.rng = rng; this.d = d; this.dunya = dunya; this.A = A;
    this.W = 420; this.g = Array.from({ length: SATIR }, () => Array(this.W).fill('.'));
    this.objs = []; this.x = 0; this.h = A.zemin.baslangic; this.ekSn = 0; this.butonNo = 0; this.heartP = A.kalp.dinlenmeOlasilik;
  }
  rnd() { return this.rng(); }
  ri(a, b) { return a + Math.floor(this.rng() * (b - a + 1)); }
  pick(a) { return a[Math.floor(this.rng() * a.length)]; }
  chance(p) { return this.rng() < p; }
  dens() { return this.A.dusman.yogunluk * (0.65 + 0.7 * this.d); }
  gm() { return klip(Math.round(lerp(this.A.bosluk.dusuk, this.A.bosluk.yuksek, this.d)), this.A.bosluk.min + 1, this.A.bosluk.mutlak); }
  gap(min, ekle) { const m = Math.max(this.A.bosluk.min, min); return this.ri(m, Math.max(m, this.gm() + ekle)); }
  at(x, y) { return y < 0 || y >= SATIR || x < 0 || x >= this.W ? '#' : this.g[y][x]; }
  set(x, y, ch) { if (y >= 0 && y < SATIR && x >= 0 && x < this.W) this.g[y][x] = ch; }
  put(x, y, ch) { if (this.at(x, y) === '.') this.set(x, y, ch); }
  flat(n) { const s = this.x; for (let i = 0; i < n; i++) for (let y = this.h; y < SATIR; y++) this.set(s + i, y, '#'); this.x += n; return s; }
  goldLine(x0, x1, y) { for (let x = x0; x <= x1; x++) this.put(x, y, 'c'); }
  goldArc(xa, xb, yb, peak) { const n = Math.max(1, xb - xa); for (let x = xa; x <= xb; x++) this.put(x, Math.round(yb - peak * Math.sin(Math.PI * (x - xa) / n)), 'c'); }
  enemy(ch, x, y, zeminde = false) { if (this.at(x, y) === '.' && (!zeminde || this.at(x, y + 1) === '#')) this.set(x, y, ch); }
  obj(o) { this.objs.push(o); }
}

// ---------- bölüm meta ----------
export function meta(id, A = AYAR) {
  const dunya = Math.ceil(id / 25), idx = (id - 1) % 25;
  const son = id % 25 === 0, chase = id % 5 === 0 && !son;
  const zamanli = !chase && !son && (idx % 5 === 1 || (dunya === 4 && idx % 5 === 3));
  const rahat = !son && !chase && id % 5 === 3;
  const genel = (id - 1) / 149, ic = idx / 24;
  let d = A.zorluk.taban + (A.zorluk.tavan - A.zorluk.taban) * ((1 - A.zorluk.dunyaIci) * genel + A.zorluk.dunyaIci * ic);
  if (rahat) d *= A.zorluk.rahat; if (chase) d *= A.zorluk.chase; if (son) d *= A.zorluk.final;
  d = klip(d * A.zorluk.genel, 0.04, 1);
  const t = (dunya - 1) / 5;
  const lo = lerp(A.uzunluk.d1[0], A.uzunluk.d6[0], t), hi = lerp(A.uzunluk.d1[1], A.uzunluk.d6[1], t);
  return { id, dunya, idx, son, chase, zamanli, rahat, d, lo, hi };
}

const SIGN = {
  cukur: 'Boşluktan önce hızlan!', adalar: 'Adadan adaya zıpla!', merdiven: 'Platformlara sırayla çık.', yuzenAdalar: 'Yüzen platformlar!',
  tirtilDuzlugu: 'Tırtılın üstüne zıpla!', ariKoridoru: 'Arıya dikkat!', ariCukur: 'Arı ve boşluk: dikkat!', sinekKoridoru: 'Sinekleri ateşle.',
  sinekCukuru: 'Sinek çukuru!', dikenTarlasi: 'Dikenler! Üstlerinden zıpla.', kutuDuvari: 'Kutuları ateşle kır!', kutuPiramit: 'Kutuların üstüne çık.',
  kutuSirasi: 'Kutuları vur: altın çıkar.', moverYatay: 'Platforma bin!', moverDikey: 'Asansör platformu: yukarı!', butonKapi: 'Butona bas, kapıya koş!',
  fallerZinciri: 'Durma! Platform düşüyor!', yayKulesi: 'Yaya bas, yüksel!', elmasGizliYay: 'Yay seni çok yükseğe atar.', elmasGizliCukur: 'Çukurda bir parıltı var...',
  elmasBecerili: 'Çift zıplamayı dene!',
};
const KALIP_IPUCU = {
  butonKapi: 'Butona bas, süre dolmadan kapıdan geç!', fallerZinciri: 'Düşen platformda durma!', yayKulesi: 'Yaya basınca çok yükselirsin!',
  kutuDuvari: 'Kutuları ateşle, içinden altın çıkar.', dikenTarlasi: 'Dikenlerin üstünden zıpla!', moverYatay: 'Hareketli platforma güvenle bin.',
  sinekKoridoru: 'Sineklerin ritmini bul.',
};

// ---------- tek seviye üretimi ----------
export function uret(id, deneme, A, tohum) {
  const m = meta(id, A);
  const rng = mulberry32(karma(tohum, id, deneme, 7));
  const c = new Ctx(rng, m.d, m.dunya, A);
  const lenHedef = Math.round(Math.min(A.uzunluk.maks - 36, (lerp(m.lo, m.hi, klip((m.idx / 24) * 0.8 + rng() * 0.2, 0, 1)) * (m.son ? A.uzunluk.finalCarpan * 1.0 : 1) * (m.chase ? A.uzunluk.chaseCarpan : 1) * (m.rahat ? A.uzunluk.rahatCarpan : 1)) + (m.son ? (m.hi - m.lo) * 0.2 : 0)));
  const bitisW = 18;
  const seq = [];                            // {ad,x0,h0}
  const run = (ad) => { const k = KALIP[ad], x0 = c.x, h0 = c.h; k.uret(c); seq.push({ ad, x0, h0, x1: c.x }); };

  // başlangıç
  c.flat(12); c.set(2, c.h - 1, 'P');
  const ek = c.ri(0, 1); void ek;

  const nK = lenHedef < 170 ? A.kontrol.kisa : lenHedef < 240 ? A.kontrol.orta : A.kontrol.uzun;
  const kontrolX = Array.from({ length: m.son ? Math.max(nK, 2) : nK }, (_, i) => Math.round(lenHedef * (i + 1) / ((m.son ? Math.max(nK, 2) : nK) + 1)));
  const elmasX = [0.2, 0.5, 0.8].map(f => Math.round(lenHedef * f));
  const elmasAd = ['elmasKolay', 'elmasBecerili', null];
  let kDone = 0, eDone = 0, sonDin = 0;
  const aralik = () => Math.round(lerp(A.dinlenmeAraligi[1], A.dinlenmeAraligi[0], c.d)) + (m.rahat ? 1 : 0);
  const sonlar = [];
  const dunyaIdx = m.dunya - 1;

  let guard = 0;
  while (c.x < lenHedef - bitisW && guard++ < 200) {
    let ad = null;
    if (kDone < kontrolX.length && c.x >= kontrolX[kDone]) { ad = 'kontrol'; kDone++; sonDin = 0; }
    else if (eDone < 3 && c.x >= elmasX[eDone]) {
      if (eDone === 2) { const ops = ['elmasGizliYay', 'elmasGizliCukur'].filter(n => !KALIP[n].ok || KALIP[n].ok(c)); ad = c.pick(ops); }
      else ad = elmasAd[eDone];
      if (KALIP[ad].ok && !KALIP[ad].ok(c)) ad = eDone === 1 ? 'elmasKolay' : 'elmasGizliCukur';
      eDone++;
    }
    else if (sonDin >= aralik() && sonlar[sonlar.length - 1] !== 'dinlenme') { ad = 'dinlenme'; sonDin = 0; }
    else {
      const adaylar = [];
      for (const k of KALIPLAR) {
        if (k.ozel || id < k.min) continue;
        if (m.chase && !k.chase) continue;
        if (k.ok && !k.ok(c)) continue;
        if (sonlar[sonlar.length - 1] === k.ad) continue;
        let w = k.w[dunyaIdx]; if (!(w > 0)) continue;
        if (k.bias) w *= k.bias(c);
        // yaklaşan 2. yinelemeyi engelle: son 3'te ikiden fazla aynı kalıp olmasın
        if (sonlar.slice(-3).filter(s => s === k.ad).length >= 1) w *= 0.35;
        adaylar.push([k, w]);
      }
      let tot = adaylar.reduce((s, [, w]) => s + w, 0), r = rng() * tot;
      for (const [k, w] of adaylar) { r -= w; if (r <= 0) { ad = k.ad; break; } }
      if (!ad) ad = adaylar[adaylar.length - 1][0].ad;
      sonDin++;
    }
    run(ad); sonlar.push(ad);
  }
  while (eDone < 3 && guard++ < 220) { // yetişemeyen elmaslar
    let ad = eDone === 0 ? 'elmasKolay' : eDone === 1 ? 'elmasBecerili' : 'elmasGizliCukur';
    if (KALIP[ad].ok && !KALIP[ad].ok(c)) ad = 'elmasKolay';
    run(ad); sonlar.push(ad); eDone++;
  }
  // bitiş
  c.flat(4);
  const bs = c.flat(8);
  c.set(bs + 5, c.h - 1, 'E'); c.put(bs + 7, c.h - 1, 'v'); c.put(bs + 1, c.h - 1, 'n');
  c.goldLine(bs + 1, bs + 3, c.h - 1);
  const genislik = c.x + 4; c.flat(4);
  c.bitisX = bs + 5;

  // ---- sonradan işlemler ----
  const gridCikti = () => c.g.map(r => r.slice(0, genislik).join(''));
  // ek düşman serpiştirme: uzun düz bölümlerde dünya temasına göre (zorluk × yoğunluk)
  {
    const tema = [['g', 'g', 'g', 'b'], ['b', 'b', 'g', 'f'], ['g', 'f', 'g', 'b'], ['g', 'g', 'b'], ['g', 'g', 'b', 'f'], ['g', 'b', 'f', 'g']][m.dunya - 1];
    const dugum = [...c.objs];
    const yasakAr = seq.filter(q => ['dinlenme', 'kontrol', 'elmasGizliYay', 'elmasGizliCukur', 'butonKapi', 'yayKulesi'].includes(q.ad));
    {
      for (let x = 16; x < c.x - 12; x += 2) {
        if (yasakAr.some(q => x >= q.x0 - 1 && x <= q.x1 + 1)) continue;
        const y = c.h > 0 ? (() => { for (let yy = 3; yy < SATIR; yy++) if (c.at(x, yy) === '#') return yy - 1; return -1; })() : -1;
        if (y < 3 || !c.chance((0.3 + 0.6 * c.d) * A.dusman.yogunluk)) continue;
        let temiz = true;
        for (let q = -2; q <= 2; q++) { const ch = c.at(x + q, y); if (ch !== '.' && ch !== 'c') temiz = false; if (c.at(x + q, y + 1) !== '#') temiz = false; }
        for (let q = -3; q <= 3; q++) for (let r = 2; r <= 5; r++) { const ch = c.at(x + q, y - r + 1); if (ch !== '.' && ch !== 'c' && ch !== 't' && ch !== 'm') temiz = false; }
        if (dugum.some(o => o.type !== 'chaser' && o.type !== 'sign' && Math.abs(o.x - x) <= 3 && Math.abs(o.y - y) <= 6)) temiz = false;
        // yakında başka düşman olmasın
        for (let q = -3; q <= 3; q++) for (let r = 0; r <= 6; r++) if ('gbf'.includes(c.at(x + q, y - r))) temiz = false;
        if (!temiz) continue;
        const t = c.pick(tema);
        c.set(x, t === 'g' ? y : t === 'b' ? y - 3 - (c.d > 0.5 ? 0 : 1) : y - 4, t);
      }
    }
  }
  // kalıp başı tabelaları
  const tabela = new Set();
  const gorulen = new Set();
  for (const s of seq) {
    if (!SIGN[s.ad] || gorulen.has(s.ad)) continue;
    gorulen.add(s.ad);
    if (!rng || rng() > 0.8) continue;
    const sx = s.x0 + 1, sy = s.h0 - 1;
    if (c.at(sx, sy) === '.' && c.at(sx, sy + 1) === '#' && !tabela.has(SIGN[s.ad])) { c.obj({ type: 'sign', x: sx, y: sy, text: SIGN[s.ad] }); tabela.add(SIGN[s.ad]); }
  }
  // başlangıç ve bitiş tabelaları
  const ilk = m.chase ? 'Canavar geliyor, koş!' : m.zamanli ? 'Süreye karşı koş!' : id % 4 === 0 ? 'İyi şanslar!' : null;
  if (ilk) c.obj({ type: 'sign', x: 6, y: AYAR.zemin.baslangic - 1, text: ilk });
  c.obj({ type: 'sign', x: c.bitisX - 4, y: c.h - 1, text: 'Bayrağa az kaldı!' });
  for (const s of seq) if (s.ad === 'kontrol') { const sx = s.x0 + 3, sy = s.h0 - 1; if (c.at(sx, sy) === '.' && !c.objs.some(o => o.type === 'sign' && o.x === sx)) { if (!tabela.has('Kontrol noktası!') && rng() < 0.4) { c.obj({ type: 'sign', x: sx, y: sy, text: 'Kontrol noktası!' }); tabela.add('Kontrol noktası!'); } } }

  // kapı sütunlarındaki karoları temizle (altın vb. kapıya yapışmasın)
  for (const o of c.objs) if (o.type === 'door') for (let y = o.y; y < o.y + o.h; y++) if (c.at(o.x, y) !== '#') c.set(o.x, y, '.');

  // altın dengeleme
  const say = () => { let n = 0; for (let y = 0; y < SATIR; y++) for (let x = 0; x < genislik; x++) if (c.g[y][x] === 'c') n++; return n; };
  const uz = klip((genislik - 140) / 160, 0, 1);
  const hedef = Math.round(klip(lerp(A.altin.min + 8, A.altin.max - 8, uz) + (rng() - 0.5) * 14, A.altin.min + 4, A.altin.max - 4));
  let n = say(), tr = 0;
  const yakin = (x, y) => c.objs.some(o => o.type !== 'chaser' && Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1 && o.type !== 'mover' && o.type !== 'faller');
  while (n < hedef && tr++ < 600) {
    const x0 = c.ri(14, genislik - 24), len = c.ri(4, 7); let y = -1;
    for (let yy = 3; yy < SATIR - 1; yy++) if (c.g[yy + 1][x0] === '#' && c.g[yy][x0] === '.') { y = yy; break; }
    if (y < 0) continue;
    let ok = true; for (let q = 0; q < len; q++) if (c.at(x0 + q, y) !== '.' || c.at(x0 + q, y + 1) !== '#' || yakin(x0 + q, y)) ok = false;
    if (!ok) continue;
    c.goldLine(x0, x0 + len - 1, y); n = say();
  }
  if (n > hedef + 4) {
    const liste = [];
    for (let y = 0; y < SATIR; y++) for (let x = 0; x < genislik; x++) if (c.g[y][x] === 'c') liste.push([x, y]);
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
    for (let i = 0; i < n - hedef && i < liste.length; i++) c.g[liste[i][1]][liste[i][0]] = '.';
  }
  // kalp: seviyede yoksa bir tane ekle (dinlenme kalıbına bağlı kalma)
  // süs
  const yasak = (x, y) => c.objs.some(o => o.type !== 'chaser' && (o.x === x || (o.type === 'door' && o.x === x)) && Math.abs((o.y ?? 0) - y) <= 1);
  const bitis = c.bitisX;
  for (let x = 5; x < genislik - 2; x++) {
    if (Math.abs(x - bitis) <= 1) continue;
    for (let y = 3; y < SATIR - 1; y++) {
      if (c.g[y][x] === '.' && c.g[y + 1][x] === '#' && c.g[y - 1][x] === '.' && rng() < 0.035 && !yasak(x, y)) { c.g[y][x] = 'tmrvn'[Math.floor(rng() * 5)]; break; }
    }
  }
  // kalp güvencesi: 3 bölümde bir yoksa dinlenme bölgesinin üstüne ekle
  let kalpSay = 0; for (const r of c.g) for (let x = 0; x < genislik; x++) if (r[x] === 'h') kalpSay++;
  if (kalpSay === 0 && (id % 3 === 0 || m.son)) {
    const s = seq.find(q => q.ad === 'dinlenme');
    if (s) c.put(s.x0 + 8, s.h0 - 3, 'h');
  }

  // mod / sınır / nesneler
  const nesneler = [];
  let tahminSn = ((c.bitisX - 2) * 16 / A.fizik.kosu) * A.sure.ekSn + c.ekSn;
  const L = {
    id, name: ADLAR[m.dunya - 1][m.idx], world: m.dunya, mode: m.chase ? 'chase' : m.zamanli ? 'timed' : 'normal', timeLimit: 0,
    player: { blaster: true, doubleJump: true }, hint: '', grid: gridCikti(), objects: [],
  };
  if (m.zamanli) L.timeLimit = Math.max(A.sure.enAz, Math.ceil(tahminSn * A.sure.carpan / 5) * 5);
  if (m.chase) {
    const t = klip(m.d / 0.8, 0, 1);
    nesneler.push({ type: 'chaser', startDelayMs: Math.round(lerp(A.chase.gecikme[0], A.chase.gecikme[1], t) / 100) * 100, speed: Math.round(lerp(A.chase.hiz[0], A.chase.hiz[1], t)) });
  }
  L.objects = [...nesneler, ...c.objs.filter(o => o.type !== 'sign'), ...c.objs.filter(o => o.type === 'sign')];
  // ipucu
  const kul = new Set(seq.map(s => s.ad));
  const ipucuHavuz = [];
  for (const [ad, t] of Object.entries(KALIP_IPUCU)) if (kul.has(ad)) ipucuHavuz.push(t);
  if (m.chase) L.hint = 'Durma, canavar yaklaşıyor!';
  else if (m.zamanli && rng() < 0.6) L.hint = 'Süre kısıtlı, acele et!';
  else if (m.son) L.hint = 'Dünyanın finali: uzun ve zorlu bir yol.';
  else L.hint = (rng() < 0.5 && ipucuHavuz.length ? ipucuHavuz : DUNYA_IPUCU[m.dunya - 1])[0] ? (rng() < 0.5 && ipucuHavuz.length ? ipucuHavuz[Math.floor(rng() * ipucuHavuz.length)] : DUNYA_IPUCU[m.dunya - 1][Math.floor(rng() * DUNYA_IPUCU[m.dunya - 1].length)]) : '';
  L.seq = seq.map(s => s.ad);
  return L;
}

// ---------- ek kontroller ----------
function ekKontrol(L, onceki) {
  const hata = [];
  const s = L.seq;
  for (let i = 2; i < s.length; i++) if (s[i] === s[i - 1] && s[i] === s[i - 2]) hata.push(`kalıp 3 kez art arda: ${s[i]}`);
  const altin = L.grid.join('').split('c').length - 1;
  if (altin < AYAR.altin.min || altin > AYAR.altin.max) hata.push(`altın sayısı ${altin}`);
  const cols = L.grid[0].length, mm = meta(L.id);
  if (cols > AYAR.uzunluk.maks || cols < 140) hata.push(`genişlik ${cols}`);
  if (mm.dunya === 1 && cols > 195) hata.push(`D1 çok uzun ${cols}`);
  if (mm.dunya === 6 && cols < 220) hata.push(`D6 çok kısa ${cols}`);
  const kc = L.grid.join('').split('K').length - 1;
  if (kc < 1 || kc > 3) hata.push(`kontrol noktası sayısı ${kc}`);
  const gh = L.grid.join('\n');
  for (const o of onceki) {
    if (o.grid.join('\n') === gh) hata.push(`seviye ${o.id} ile aynı grid`);
    const n = Math.min(o.seq.length, s.length); let es = 0; for (let i = 0; i < n; i++) if (o.seq[i] === s[i]) es++;
    if (es / Math.max(o.seq.length, s.length) > 0.5 && n > 6) hata.push(`seviye ${o.id} ile kalıp dizisi çok benzer`);
  }
  return hata;
}

function bicim(L) {
  const { seq, ...o } = L;
  const satirlar = [];
  satirlar.push(`  "id": ${o.id},`, `  "name": ${JSON.stringify(o.name)},`, `  "world": ${o.world},`, `  "mode": "${o.mode}",`, `  "timeLimit": ${o.timeLimit},`);
  satirlar.push(`  "player": ${JSON.stringify(o.player)},`, `  "hint": ${JSON.stringify(o.hint)},`);
  satirlar.push('  "grid": [', o.grid.map(r => `    "${r}"`).join(',\n'), '  ],');
  satirlar.push('  "objects": [', o.objects.map(x => '    ' + JSON.stringify(x)).join(',\n'), '  ]');
  return '{\n' + satirlar.join('\n') + '\n}\n';
}

// ---------- ana akış ----------
export function main(argv) {
  const poz = argv.filter(a => !a.startsWith('--') && !/^\d+$/.test(a) || false);
  const sayilar = argv.filter(a => /^\d+$/.test(a)).map(Number);
  let tohum = AYAR.tohum; const si = argv.indexOf('--seed'); if (si >= 0) tohum = Number(argv[si + 1]);
  const sayiArg = argv.filter((a, i) => /^\d+$/.test(a) && !(si >= 0 && i === si + 1)).map(Number);
  const ilk = sayiArg[0] ?? 6, son = sayiArg[1] ?? 150, kuru = argv.includes('--kuru'), sessiz = argv.includes('--sessiz');
  void poz; void sayilar;
  const dir = path.join(KOK, 'src', 'levels');
  if (ilk < 6) { console.error('Demo seviyeler (1-5) üretilmez; ilk >= 6 olmalı.'); process.exit(2); }
  const onceki = [];
  const adlar = new Set();
  let yenidenDeneme = 0;
  for (let id = ilk; id <= son; id++) {
    let L = null, sonHata = [];
    for (let k = 0; k < AYAR.deneme; k++) {
      const a = uret(id, k, AYAR, tohum);
      const r = dogrula({ ...a, seq: undefined }, `level-${String(id).padStart(3, '0')}.json`);
      const e = [...r.hata, ...ekKontrol(a, onceki)];
      if (adlar.has(a.name)) e.push('ad tekrar');
      if (!e.length) { L = a; L.__uyari = r.uyari.length; L.__ozet = r.ozet; if (k) yenidenDeneme += k; break; }
      sonHata = e;
    }
    if (!L) { console.error(`HATA: seviye ${id} ${AYAR.deneme} denemede üretilemedi:\n  ${sonHata.slice(0, 5).join('\n  ')}`); process.exit(1); }
    adlar.add(L.name); onceki.push(L);
    if (!kuru) fs.writeFileSync(path.join(dir, `level-${String(id).padStart(3, '0')}.json`), bicim(L));
    if (!sessiz) { const o = L.__ozet; console.log(`${String(id).padStart(3)} D${L.world} ${L.mode.padEnd(6)} ${String(o.cols).padStart(3)}k altın=${String(o.altin).padStart(2)} düşman=${String(o.dusman).padStart(2)} uyarı=${L.__uyari} "${L.name}"`); }
  }
  console.log(`${son - ilk + 1} seviye ${kuru ? 'doğrulandı' : 'yazıldı'} (tohum ${tohum}, yeniden deneme ${yenidenDeneme})`);
}
import { pathToFileURL } from 'node:url';
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main(process.argv.slice(2));
