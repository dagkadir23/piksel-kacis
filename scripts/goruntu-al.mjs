// Telefon emülasyonunda (yatay 2400x1080, DPR 2.75, dokunmatik) menü / bölüm / mağaza ekran görüntüsü alır.
// Kullanım: PW=<playwright> node scripts/goruntu-al.mjs <dist> <çıktı klasörü> <önek> [dpr=2.75]
import http from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = await import(process.env.PW || 'playwright');
const [dist, cikti, onek = 'x', dprS = '2.75'] = process.argv.slice(2);
mkdirSync(cikti, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const sv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = join(dist, p); if (!existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); }).listen(0);
const dpr = +dprS;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: Math.round(2400 / dpr), height: Math.round(1080 / dpr) }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
await ctx.route((u) => !u.href.startsWith(`http://localhost:${sv.address().port}`), (r) => r.abort());
const pg = await ctx.newPage();
await pg.goto(`http://localhost:${sv.address().port}/`);
await pg.waitForFunction(() => window.__game?.scene?.isActive('Menu'), null, { timeout: 120000 });
await pg.waitForTimeout(1500);
const bilgi = await pg.evaluate(() => ({ inner: [innerWidth, innerHeight, devicePixelRatio], RES: window.__RES, canvas: (() => { const c = document.querySelector('canvas'); return [c.width, c.height, c.style.width, c.style.height]; })() }));
console.log(JSON.stringify(bilgi));
const sh = (ad) => pg.screenshot({ path: join(cikti, `${onek}-${ad}.png`) });
await sh('menu');
await pg.evaluate(() => { window.__game.scene.stop('Menu'); window.__game.scene.start('Shop'); }); await pg.waitForTimeout(1500); await sh('magaza');
await pg.evaluate(() => { window.__game.scene.stop('Shop'); window.__game.scene.start('Game', { levelId: 30 }); }); await pg.waitForTimeout(3500); await sh('bolum');
await b.close(); sv.close();
