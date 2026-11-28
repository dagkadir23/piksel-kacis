// Donma / sızıntı ölçümü: menü → bölüm → bitir → sonraki bölüm döngüsünü CPU yavaşlatmasıyla çalıştırır.
// Kullanım: PW=<playwright yolu> node scripts/donma-testi.mjs <dist klasörü> [tur=18] [cpu=5] [mod=asili|sade]
// dist, VITE_TEST_HOOK=1 ile derlenmiş olmalı (npx vite build --outDir <klasör>); üretim derlemesinde kanca yoktur.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = await import(process.env.PW || 'playwright');
const [dist, turS = '18', cpuS = '5', mod = 'asili'] = process.argv.slice(2);
const TUR = +turS, CPU = +cpuS;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const dis = { istek: 0, liste: [] };
const sunucu = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = join(dist, p);
  if (!existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(0);
const port = sunucu.address().port;
const tarayici = await chromium.launch();
const ctx = await tarayici.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const sayfa = await ctx.newPage();
const hatalar = [];
sayfa.on('pageerror', (e) => hatalar.push('pageerror: ' + e.message + ' | ' + String(e.stack).split('\n').slice(1, 6).join(' <- ')));
sayfa.on('console', (m) => { if (m.type() === 'error') hatalar.push('console: ' + m.text()); });
// Dış istekler: asili = hiç cevap vermez (sunucu yok / DNS takılıyor), sade = sayılır ve kesilir
await ctx.route((u) => !u.href.startsWith(`http://localhost:${port}`) && !u.href.startsWith(`http://127.0.0.1:${port}`), (r) => {
  dis.istek++; dis.liste.push(r.request().url()); if (process.env.DBG) console.log('DIS', r.request().url());
  if (mod === 'asili') return; // asılı bırak
  return r.abort();
});
await sayfa.addInitScript((kayit) => {
  window.__dt = 0; const n = Date.now.bind(Date); Date.now = () => n() + window.__dt; window.__lt = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ entryTypes: ['longtask'] }); } catch {}
  if (kayit) { try { localStorage.setItem('pikselkacis.save.v1', kayit); } catch {} }
}, process.env.KAYIT || '');
const cdp = await ctx.newCDPSession(sayfa);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await sayfa.goto(`http://localhost:${port}/`);
try { await sayfa.waitForFunction(() => window.__game?.scene?.isActive('Menu'), null, { timeout: 240000 }); }
catch (e) { console.log('AÇILIŞ TAKILDI; aktif sahneler:', await sayfa.evaluate(() => window.__game?.scene.scenes.filter((s) => s.sys.isActive()).map((s) => s.sys.settings.key).join(',')), hatalar); process.exit(1); }

const olc = () => sayfa.evaluate(() => {
  const g = window.__game, sc = g.scene.scenes;
  let dinleyici = 0, nesne = 0;
  for (const s of sc) { for (const n of s.events.eventNames()) dinleyici += s.events.listenerCount(n); nesne += s.children?.length || 0; }
  const aktif = sc.filter((s) => s.sys.isActive()).map((s) => s.sys.settings.key).join(',');
  return { aktif, dinleyici, nesne, scaleResize: g.scale.listenerCount('resize'), gameEvents: g.events.eventNames().reduce((a, n) => a + g.events.listenerCount(n), 0),
    doku: Object.keys(g.textures.list).length, ls: Object.values(localStorage).reduce((a, v) => a + v.length, 0), heap: performance.memory?.usedJSHeapSize || 0 };
});
const bekle = (fn, arg, ms = 30000) => sayfa.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
const sonuc = [];
let donma = 0;
for (let i = 0; i < TUR; i++) {
  const lv = (i % 12) + 1;
  await sayfa.evaluate(() => { window.__dt += 120000; window.__lt.length = 0; }); // geçiş reklamı aralığı hep dolsun
  const t0 = Date.now();
  try {
    await sayfa.evaluate((l) => { const g = window.__game; g.scene.getScene('Menu').scene.start('Game', { levelId: l }); }, lv);
    await bekle(() => { const g = window.__game.scene.getScene('Game'); return g?.sys.isActive() && g.player && !g.finished; });
    await sayfa.waitForTimeout(150);
    await sayfa.evaluate(() => window.__game.scene.getScene('Game').complete());
    await bekle(() => window.__game.scene.isActive('Result'));
    await sayfa.waitForTimeout(300);
    // "Sonraki Bölüm" düğmesine bas (sahneGit: gerekirse geçiş reklamı katmanı da çıkar)
    await sayfa.evaluate(() => {
      const r = window.__game.scene.getScene('Result');
      const c = r.children.list.find((o) => o.type === 'Container' && o.list.some((x) => x.text === 'Sonraki Bölüm' || x.text === 'Bölümler'));
      c.emit('pointerdown', {}); c.emit('pointerup', { x: 0, y: 0, downX: 0, downY: 0, getDistance: () => 0, distance: 0 });
    });
    await bekle(() => { const g = window.__game.scene.getScene('Game'); return g?.sys.isActive() && g.player && !window.__game.scene.isActive('Result') && !window.__game.scene.isActive('Katman'); }, null, 20000);
  } catch (e) { donma++; hatalar.push(`tur ${i + 1} (bölüm ${lv}) TAKILDI: ${e.message.split('\n')[0]} | aktif: ${(await olc()).aktif}`); }
  const dt = Date.now() - t0;
  const lt = await sayfa.evaluate(() => Math.max(0, ...window.__lt));
  const o = await olc();
  sonuc.push({ tur: i + 1, bolum: lv, ms: dt, enUzunGorev: Math.round(lt), ...o });
  console.log('tur', i + 1, 'bolum', lv, dt + ' ms', 'uzun görev', Math.round(lt), 'dinleyici', o.dinleyici, 'doku', o.doku, 'ls', o.ls, o.aktif);
  // menüye dön
  await sayfa.evaluate(() => { const g = window.__game; g.scene.stop('Hud'); g.scene.stop('Game'); g.scene.stop('Katman'); g.scene.stop('Result'); g.scene.start('Menu'); });
  await bekle(() => window.__game.scene.isActive('Menu')).catch(() => { donma++; hatalar.push(`tur ${i + 1} menüye dönülemedi`); });
}
if (mod === 'sade') { // sade sürümde sunucu/reklam/para düğmeleri görünmemeli
  const yasak = ['Profil', 'Sıralama', 'Arkadaşlar', 'Paketler', 'Ücretsiz', 'Reklam', 'reklam', 'Satın alımları', 'Rövanş'];
  const bulunan = [];
  for (const [sahne, veri] of [['Menu'], ['Shop'], ['Daily', { sekme: 'cark' }], ['Settings'], ['LevelSelect'], ['Chest']]) {
    await sayfa.evaluate(([a, v]) => { const g = window.__game; g.scene.stop('Menu'); g.scene.start(a, v); }, [sahne, veri]);
    await sayfa.waitForTimeout(1500);
    const metin = await sayfa.evaluate((a) => { const o = []; const gez = (l) => { for (const x of l) { if (x.text !== undefined) o.push(String(x.text)); if (x.list) gez(x.list); } }; gez(window.__game.scene.getScene(a).children.list); return o.join('|'); }, sahne);
    for (const y of yasak) if (metin.includes(y)) bulunan.push(`${sahne}: "${y}"`);
  }
  console.log('Gizli olması gereken ama görünen:', bulunan.length ? bulunan.join('; ') : 'yok');
}
console.log('tur bolum ms enUzunGorev dinleyici nesne scaleResize gameEv doku lsByte heapMB aktif');
for (const r of sonuc) console.log(r.tur, r.bolum, r.ms, r.enUzunGorev, r.dinleyici, r.nesne, r.scaleResize, r.gameEvents, r.doku, r.ls, (r.heap / 1048576).toFixed(1), r.aktif);
console.log(`\nTakılma: ${donma} | dış istek: ${dis.istek}${dis.istek ? ' (' + [...new Set(dis.liste)].slice(0, 3).join(', ') + ')' : ''}`);
console.log('Hata sayısı:', hatalar.length); for (const h of hatalar.slice(0, 15)) console.log(' -', h);
await tarayici.close(); sunucu.close();
