// Seviye doğrulayıcı: şema + yaklaşık (muhafazakâr) erişilebilirlik.
// Kullanım: node scripts/seviye-dogrula.mjs [dosya...]   (npm run levels:check)
// Başka betikten: import { dogrula, yukle } from './seviye-dogrula.mjs'
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PHYS, LEVEL_ROWS } from '../src/config.js';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GECERLI = new Set('.#=^PEKcdhgbfsxtmrvn'.split(''));
const KATI = new Set(['#', 'x']);                 // dolu karo (üstünde durulur, içinden geçilmez)
const DESTEK = new Set(['#', 'x', '=']);          // üstünde durulabilen karolar
const SURUS = new Set(['mover', 'faller', 'button', 'door', 'chaser', 'sign']);
const SPRING_UP = 8;

// Tek zıplamada h karo yüksekteki hedefe en fazla kaç karo yatay (hücre farkı) gidilir — fizikten, 0.3 pay.
function tekDx(h) {
  const v = PHYS.jumpVel, g = PHYS.gravity;
  const y = h * 16, disc = v * v - 2 * g * y;
  if (disc < 0) return -1;
  const t = (v + Math.sqrt(disc)) / g;
  return Math.floor((PHYS.runSpeed * t) / 16 - 0.3);
}
function ciftDx(h) {   // PHYS.maxDoubleGap: h=0 → gap+1 hücre, her karo yükseklik 1 hücre azaltır
  return PHYS.maxDoubleGap + 1 - h;
}

export function dogrula(L, dosyaAdi = '') {
  const hata = [], uyari = [];
  const E = (m) => hata.push(m), W = (m) => uyari.push(m);
  const g = L.grid;
  if (!Array.isArray(g) || !g.length) { E('grid yok'); return { hata, uyari, ozet: {} }; }
  const rows = g.length, cols = g[0].length;
  if (rows !== LEVEL_ROWS) E(`satır sayısı ${rows}, ${LEVEL_ROWS} olmalı`);
  g.forEach((r, i) => { if (typeof r !== 'string' || r.length !== cols) E(`satır ${i} uzunluğu ${r?.length} (beklenen ${cols})`); });
  if (hata.length) return { hata, uyari, ozet: {} };
  if (cols < 40) W(`genişlik ${cols} çok dar`);

  if (typeof L.id !== 'number') E('id sayı olmalı');
  if (dosyaAdi) { const m = /level-(\d+)\.json$/.exec(dosyaAdi); if (m && +m[1] !== L.id) E(`id ${L.id} dosya adıyla uyuşmuyor`); }
  if (!L.name || typeof L.name !== 'string') E('name eksik');
  if (!['normal', 'chase', 'timed'].includes(L.mode)) E(`mode geçersiz: ${L.mode}`);
  if (L.mode === 'timed' && !(L.timeLimit > 0)) E('timed modda timeLimit > 0 olmalı');
  if (!L.player || typeof L.player.blaster !== 'boolean' || typeof L.player.doubleJump !== 'boolean') E('player.blaster/doubleJump boolean olmalı');
  if (typeof L.world !== 'number') E('world sayı olmalı');
  if (L.hint != null && typeof L.hint !== 'string') E('hint metin olmalı');

  const cnt = {}; let P = null, goals = [];
  const diamonds = [], coins = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = g[y][x];
    if (!GECERLI.has(c)) { E(`bilinmeyen karakter '${c}' (${x},${y})`); continue; }
    cnt[c] = (cnt[c] || 0) + 1;
    if (c === 'P') P = { x, y };
    if (c === 'E') goals.push({ x, y });
    if (c === 'd') diamonds.push({ x, y });
    if (c === 'c') coins.push({ x, y });
  }
  if (cnt.P !== 1) E(`P sayısı ${cnt.P || 0} (tam 1 olmalı)`);
  if (!cnt.E) E('en az 1 E gerekli');
  if (cnt.d !== 3) E(`elmas (d) sayısı ${cnt.d || 0} (tam 3 olmalı)`);

  // objects
  const objs = L.objects || [];
  const inb = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows;
  const buttons = new Map(), doors = [], movers = [], fallers = [];
  let chasers = 0;
  objs.forEach((o, i) => {
    const t = o.type, ad = `objects[${i}] ${t}`;
    if (!SURUS.has(t)) { E(`${ad}: bilinmeyen tür`); return; }
    if (t === 'chaser') {
      chasers++;
      if (typeof o.startDelayMs !== 'number' || typeof o.speed !== 'number') E(`${ad}: startDelayMs/speed sayı olmalı`);
      return;
    }
    if (!inb(o.x, o.y)) { E(`${ad}: x,y sınır dışı/tam sayı değil`); return; }
    if (t === 'sign') { if (typeof o.text !== 'string' || !o.text) E(`${ad}: text eksik`); }
    if (t === 'button') {
      if (!o.id) E(`${ad}: id eksik`); else if (buttons.has(o.id)) E(`${ad}: id tekrar (${o.id})`); else buttons.set(o.id, o);
      if (!(o.durationMs >= 1000)) E(`${ad}: durationMs >= 1000 olmalı`);
    }
    if (t === 'door') {
      if (!(Number.isInteger(o.h) && o.h >= 1)) E(`${ad}: h tam sayı >= 1 olmalı`);
      else if (o.y + o.h > rows) E(`${ad}: kapı alttan taşıyor`);
      doors.push(o);
    }
    if (t === 'mover') {
      const w = o.w ?? 1;
      if (!(w >= 1)) E(`${ad}: w >= 1`);
      if (!Array.isArray(o.path) || o.path.length < 2 || !o.path.every(p => Array.isArray(p) && inb(p[0], p[1]) && p[0] + w <= cols)) E(`${ad}: path en az 2 geçerli nokta olmalı`);
      if (!(o.speed > 0)) E(`${ad}: speed > 0 olmalı`);
      movers.push({ ...o, w });
    }
    if (t === 'faller') fallers.push({ ...o, w: o.w ?? 1 });
  });
  for (const d of doors) {
    if (!d.button) E(`door (${d.x},${d.y}): button alanı yok`);
    else if (!buttons.has(d.button)) E(`door (${d.x},${d.y}): '${d.button}' butonu yok`);
  }
  for (const [id] of buttons) if (!doors.some(d => d.button === id)) W(`button '${id}' hiçbir kapıya bağlı değil`);
  if (L.mode === 'chase' && !chasers) E('chase modda chaser nesnesi gerekli');
  if (L.mode !== 'chase' && chasers) W('chaser var ama mode chase değil');
  if (hata.length) return { hata, uyari, ozet: { cols, ...cnt } };

  // ---- erişilebilirlik
  const dj = !!L.player.doubleJump;
  const J = dj ? PHYS.maxDoubleJumpUp : PHYS.maxJumpUp;
  const dxMax = (h) => (dj ? ciftDx(Math.max(h, 0)) : tekDx(Math.max(h, 0)));
  const ch = (x, y) => (x < 0 || x >= cols || y < 0 ? '#' : y >= rows ? '.' : g[y][x]);
  const blk = (x, y) => KATI.has(ch(x, y)) || ch(x, y) === '^';

  // platform nesneleri: (x,y) hücresi destek olur
  const platHucre = new Set(), key = (x, y) => y * 4096 + x;
  const moverGrup = new Map();
  movers.forEach((m, mi) => {
    const [a, b] = [m.path[0], m.path[m.path.length - 1]];
    for (let k = 0; k < m.path.length - 1; k++) {
      const [x0, y0] = m.path[k], [x1, y1] = m.path[k + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= n; s++) {
        const px = Math.round(x0 + (x1 - x0) * s / n), py = Math.round(y0 + (y1 - y0) * s / n);
        for (let w = 0; w < m.w; w++) { platHucre.add(key(px + w, py)); const gk = moverGrup.get(mi) || []; gk.push([px + w, py - 1]); moverGrup.set(mi, gk); }
      }
    }
  });
  for (const f of fallers) for (let w = 0; w < f.w; w++) platHucre.add(key(f.x + w, f.y));

  const bos = (x, y) => !blk(x, y);
  const destek = (x, y) => { const c = ch(x, y + 1); return DESTEK.has(c) || platHucre.has(key(x, y + 1)); };
  const ayakta = (x, y) => x >= 0 && x < cols && y >= 0 && y < rows && bos(x, y) && destek(x, y);

  // (x,y)'den (tx,ty) hücresine yay: yer değiştirme + çarpışma kutusu kontrolü
  function yay(x, y, tx, ty, Jx, dxf) {
    const dx = Math.abs(tx - x), h = y - ty;
    if (h > Jx) return false;
    const lim = dxf(h);
    const ekstra = h < 0 ? Math.floor(-h / 4) : 0;
    if (dx > lim + ekstra) return false;
    if (dx === 0 && h === 0) return false;
    const top = Math.min(y, ty) - 1, lo = Math.min(x, tx), hi = Math.max(x, tx);
    for (let c = lo; c <= hi; c++) {
      const bot = c === x ? y : c === tx ? ty : top;
      for (let r = top; r <= bot; r++) if (blk(c, r)) return false;
    }
    return true;
  }
  const dxYay = (h) => (dj ? ciftDx(Math.max(h, 0)) : tekDx(Math.max(h, 0)));
  const dxSpring = (h) => Math.max(1, 5 - Math.floor(Math.max(h, 0) / 2));

  const id = (x, y) => y * cols + x;
  const seen = new Set(), kuyruk = [];
  // başlangıç: P'nin altına düş
  let sy = P.y; while (sy < rows && !ayakta(P.x, sy)) sy++;
  if (sy >= rows) { E('P altında zemin yok'); return { hata, uyari, ozet: { cols, ...cnt } }; }
  if (sy - P.y > 2) W(`P ${sy - P.y} karo yukarıda havada`);
  seen.add(id(P.x, sy)); kuyruk.push([P.x, sy]);
  const nodes = [];
  const grupDugum = new Map();   // mover → ayakta hücreleri
  const gorulduMover = new Set();
  while (kuyruk.length) {
    const [x, y] = kuyruk.pop(); nodes.push([x, y]);
    const spring = ch(x, y) === 's';
    const Jx = spring ? SPRING_UP : J, f = spring ? dxSpring : dxYay;
    const maxDx = Math.max(f(0), 1) + 2;
    for (let tx = x - maxDx - 1; tx <= x + maxDx + 1; tx++) for (let ty = y - Jx; ty < rows; ty++) {
      if (tx < 0 || tx >= cols || seen.has(id(tx, ty))) continue;
      if (!ayakta(tx, ty)) continue;
      if (yay(x, y, tx, ty, Jx, f)) { seen.add(id(tx, ty)); kuyruk.push([tx, ty]); }
    }
    // hareketli platforma binme: aynı platformun tüm hücreleri
    movers.forEach((m, mi) => {
      const hs = moverGrup.get(mi) || [];
      if (gorulduMover.has(mi)) return;
      if (hs.some(([hx, hy]) => hx === x && hy === y)) {
        gorulduMover.add(mi);
        for (const [hx, hy] of hs) if (bos(hx, hy) && !seen.has(id(hx, hy))) { seen.add(id(hx, hy)); kuyruk.push([hx, hy]); }
      }
    });
  }
  // hedeflere erişim: hücreye ulaşan düğüm var mı (destek şartsız)
  const dugumKumesi = nodes;
  function ulasilir(cx, cy) {
    if (seen.has(id(cx, cy))) return true;
    for (const [x, y] of dugumKumesi) {
      const sp = ch(x, y) === 's';
      if (yay(x, y, cx, cy, sp ? SPRING_UP : J, sp ? dxSpring : dxYay)) return true;
    }
    return false;
  }
  const ulas = {};
  for (const gl of goals) if (!ulasilir(gl.x, gl.y)) E(`E (${gl.x},${gl.y}) erişilemiyor`);
  diamonds.forEach(d => { if (!ulasilir(d.x, d.y)) E(`elmas (${d.x},${d.y}) erişilemiyor`); });
  let ulasilamazAltin = 0;
  coins.forEach(c => { if (!ulasilir(c.x, c.y)) { ulasilamazAltin++; W(`altın (${c.x},${c.y}) erişilemiyor`); } });
  const hs = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (g[y][x] === 'h' && !ulasilir(x, y)) W(`kalp (${x},${y}) erişilemiyor`);
  // çukur: alt satırda boşluk olmalı
  const altBos = [...g[rows - 1]].filter(c => c === '.' ).length;
  if (!altBos) W('alt satırda hiç çukur yok');
  const enUzakX = nodes.reduce((m, [x]) => Math.max(m, x), 0);
  if (hata.length) uyari.unshift(`en uzak ulaşılan düğüm x=${enUzakX}`);
  const minSn = goals.length ? Math.round((Math.max(...goals.map(q => q.x)) - P.x) * 16 / PHYS.runSpeed) : 0;

  return { hata, uyari, ozet: { cols, altin: coins.length, elmas: diamonds.length, kalp: cnt.h || 0, dusman: (cnt.g || 0) + (cnt.b || 0) + (cnt.f || 0), minSn, ulasilan: seen.size } };
}

export function yukle(dosya) {
  try { return JSON.parse(fs.readFileSync(dosya, 'utf8')); } catch (e) { return { __hata: e.message }; }
}

function main() {
  const arg = process.argv.slice(2);
  const dir = path.join(KOK, 'src', 'levels');
  const dosyalar = arg.length ? arg : fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^level-\d+\.json$/.test(f)).sort().map(f => path.join(dir, f)) : [];
  if (!dosyalar.length) { console.log('seviye dosyası yok'); process.exit(1); }
  let kotu = 0;
  const idler = new Set();
  for (const f of dosyalar) {
    const L = yukle(f), ad = path.basename(f);
    if (L.__hata) { console.log(`HATA  ${ad}: JSON okunamadı: ${L.__hata}`); kotu++; continue; }
    const r = dogrula(L, f);
    if (idler.has(L.id)) r.hata.push(`id ${L.id} başka dosyada da var`); idler.add(L.id);
    const o = r.ozet;
    const ozet = o.cols ? `${o.cols}x17 altın=${o.altin} elmas=${o.elmas} kalp=${o.kalp} düşman=${o.dusman} ~min ${o.minSn}sn` : '';
    console.log(`${r.hata.length ? 'HATA ' : 'TAMAM'} ${ad} "${L.name}" ${ozet}`);
    r.hata.forEach(h => console.log(`   x ${h}`));
    r.uyari.slice(0, +(process.env.UYARI || 8)).forEach(h => console.log(`   ! ${h}`));
    if (r.uyari.length > 8) console.log(`   ! ... +${r.uyari.length - 8} uyarı daha`);
    if (r.hata.length) kotu++;
  }
  console.log(kotu ? `\n${kotu} seviyede hata var` : `\n${dosyalar.length} seviye geçti`);
  process.exit(kotu ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
