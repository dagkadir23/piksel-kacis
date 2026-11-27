// Vite çıktısını (dist/) TEK bir HTML dosyasına gömer: expo/assets/oyun/oyun.html
// - JS + CSS satır içi; CSS içindeki yazı tipleri data URI
// - kalan her dosya (png, json, ...) base64 haritaya girer; açılışta Blob URL'ye çevrilir
// - fetch / XMLHttpRequest.open / Image.src göreli yolları bu Blob URL'lere yönlendirilir
// - dinamik import("./parca.js") çağrıları Blob modülüne çevrilir
// Kullanım: önce vite build, sonra node scripts/tek-dosya.mjs
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname, dirname, posix, relative, resolve } from 'node:path';

const DIST = resolve('dist');
const HEDEF = resolve('expo/assets/oyun/oyun.html');
if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist/index.html yok; önce vite build çalıştırın.');

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml',
};
const mime = (d) => MIME[extname(d).toLowerCase()] || 'application/octet-stream';

// dist altındaki tüm dosyalar (dist köküne göre, / ayraçlı)
function gez(dir, out = []) {
  for (const ad of readdirSync(dir)) {
    const p = join(dir, ad);
    if (statSync(p).isDirectory()) gez(p, out); else out.push(relative(DIST, p).split('\\').join('/'));
  }
  return out;
}
const tum = gez(DIST);
const oku = (g) => readFileSync(join(DIST, g));

let html = oku('index.html').toString('utf8');

// 1) index.html'deki script ve link etiketlerini çıkar
const girisJs = [];
const girisCss = [];
html = html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>\s*/g, (_, s) => { girisJs.push(posix.normalize(s)); return ''; });
html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>\s*/g, (_, s) => { girisCss.push(posix.normalize(s)); return ''; });
html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>\s*/g, '');
if (!girisJs.length) throw new Error('index.html içinde script bulunamadı');

const kullanilan = new Set(['index.html', ...girisJs, ...girisCss]);

// 2) CSS: url(...) içindeki yerel dosyaları data URI yap
let css = '';
for (const c of girisCss) {
  let metin = oku(c).toString('utf8');
  metin = metin.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g, (tam, _q, u) => {
    if (/^(data:|https?:|#)/.test(u)) return tam;
    const yol = posix.normalize(posix.join(posix.dirname(c), u.split(/[?#]/)[0]));
    if (!tum.includes(yol)) return tam;
    kullanilan.add(yol);
    return `url(data:${mime(yol)};base64,${oku(yol).toString('base64')})`;
  });
  css += metin + '\n';
}

// 3) JS parçaları: girişler dışındaki .js dosyaları dinamik import ile yüklenen parçalardır
const parcalar = tum.filter((g) => g.endsWith('.js') && !girisJs.includes(g));
parcalar.forEach((g) => kullanilan.add(g));
const parcaHarita = {};
const BASE_URL = '"file:///pk/assets/oyun.js"'; // import.meta.url yerine sabit, new URL(...) çözümü bozulmasın

function jsDuzelt(kod) {
  // import("./x.js", ...) -> __pkImport("x.js")
  kod = kod.replace(/\bimport\(\s*(['"`])\.\/([^'"`]+)\1/g, (_, _q, ad) => `__pkImport(${JSON.stringify(ad)}`);
  kod = kod.replace(/import\.meta\.url/g, BASE_URL);
  return kod;
}
for (const p of parcalar) parcaHarita[posix.basename(p)] = jsDuzelt(oku(p).toString('utf8'));
let ana = girisJs.map((j) => jsDuzelt(oku(j).toString('utf8'))).join('\n');
// kapanış etiketi sızmasın
const guvenli = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

// 4) Kalan tüm dosyalar -> base64 harita
const dosyalar = {};
for (const g of tum) {
  if (kullanilan.has(g)) continue;
  dosyalar[g] = [mime(g), oku(g).toString('base64')];
}

// 5) Ön betik: yol -> Blob URL yönlendirmesi
const on = `
(function () {
  var D = ${JSON.stringify(dosyalar)};
  var P = ${JSON.stringify(parcaHarita)};
  var onbellek = {};
  function b64(s) { var i = atob(s), n = i.length, u = new Uint8Array(n); while (n--) u[n] = i.charCodeAt(n); return u; }
  function blobUrl(k) {
    if (onbellek[k]) return onbellek[k];
    var e = D[k]; if (!e) return null;
    return (onbellek[k] = URL.createObjectURL(new Blob([b64(e[1])], { type: e[0] })));
  }
  // verilen adresi harita anahtarına çevir (göreli, mutlak, ?sorgu ve #parça tolere edilir)
  function coz(u) {
    if (typeof u !== 'string' && !(u && u.href)) return null;
    u = String(u.href || u);
    if (/^(blob:|data:)/.test(u)) return null;
    var y = u.split('#')[0].split('?')[0].replace(/^[a-z][a-z0-9+.-]*:\\/\\/[^\\/]*/i, '').replace(/^file:/i, '');
    try { y = decodeURIComponent(y); } catch (e) {}
    var s = y.split('/').filter(function (x) { return x && x !== '.'; });
    for (var i = 0; i < s.length; i++) { var k = s.slice(i).join('/'); if (D[k]) return k; }
    return null;
  }
  window.__pkCoz = function (u) { var k = coz(u); return k ? blobUrl(k) : null; };
  var f0 = window.fetch;
  window.fetch = function (u, o) { var b = window.__pkCoz(u); return f0.call(this, b || u, o); };
  var o0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { var b = window.__pkCoz(u); var a = Array.prototype.slice.call(arguments); if (b) a[1] = b; return o0.apply(this, a); };
  try {
    var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true, enumerable: d.enumerable, get: d.get,
      set: function (v) { var b = window.__pkCoz(v); d.set.call(this, b || v); }
    });
  } catch (e) {}
  window.__pkImport = function (ad) {
    var kod = P[ad]; if (kod == null) return Promise.reject(new Error('parca yok: ' + ad));
    return import(URL.createObjectURL(new Blob([kod], { type: 'text/javascript' })));
  };
})();
`;

const cikti = html
  .replace('</head>', () => `<script>${guvenli(on)}</script>\n<style>\n${css}</style>\n</head>`)
  .replace('</body>', () => `<script type="module">\n${guvenli(ana)}\n</script>\n</body>`);

mkdirSync(dirname(HEDEF), { recursive: true });
writeFileSync(HEDEF, cikti);
console.log(`tek dosya hazır: ${HEDEF} (${(Buffer.byteLength(cikti) / 1048576).toFixed(2)} MB; ${Object.keys(dosyalar).length} gömülü dosya, ${parcalar.length} parça)`);
