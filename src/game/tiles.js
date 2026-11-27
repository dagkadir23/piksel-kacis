// Kenney "Pixel Line" karoları: saydam kopya (kt) + zemin için otomatik kenar karosu seçimi.
// Zemin çizgi tarzıdır: üstte çimen çizgisi, yanlarda dikey çimen, altta çizgi yok (duvar uçları sarkık kök).
// Birden çok parçanın üst üste gelmesi gereken durumlar (ör. iki yan duvar, duvar + iç köşe) için
// Preload'da 'tiles-ground' dokusuna birleşik karolar eklenir.

export const GROUND_KEY = 'tiles-ground';
export const KT = 'kt';
const BG = [252, 223, 205];

let MASK_TILE = null; // 64 komşuluk maskesi → karo indeksi

// U,D,L,R: üst/alt/sol/sağ komşu katı mı; UL,UR: çapraz üst komşular.
function parts(U, D, L, R, UL, UR) {
  const top = !U, left = !L, right = !R, dangle = !D;
  const c = [];
  if (top) {
    if (left && right) c.push(dangle ? 9 : 19);
    else if (left) c.push(dangle ? 27 : 3);
    else if (right) c.push(dangle ? 28 : 5);
    else c.push(4);
  } else {
    if (left && right) { if (dangle) c.push(29); else c.push(13, 15); }
    else if (left) c.push(dangle ? 16 : 13);
    else if (right) c.push(dangle ? 18 : 15);
    if (!left && !UL) c.push(23);
    if (!right && !UR) c.push(24);
  }
  if (!c.length) c.push(14);
  return c;
}

export function buildTileTextures(scene) {
  const tm = scene.textures;
  const src = tm.get('kenney').getSourceImage();

  // Saydam kopya: arka plan rengi (#FCDFCD) → saydam. Süs, platform, bulut için.
  if (!tm.exists(KT)) {
    const kt = tm.createCanvas(KT, src.width, src.height);
    kt.context.drawImage(src, 0, 0);
    const img = kt.context.getImageData(0, 0, src.width, src.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] === BG[0] && d[i + 1] === BG[1] && d[i + 2] === BG[2]) d[i + 3] = 0;
    }
    kt.context.putImageData(img, 0, 0);
    kt.refresh();
    tm.addSpriteSheet(KT, kt, { frameWidth: 16, frameHeight: 16 });
  }

  // Birleşik zemin karoları
  const combos = new Map();
  const maskKey = [];
  for (let m = 0; m < 64; m++) {
    const c = parts(!!(m & 1), !!(m & 2), !!(m & 4), !!(m & 8), !!(m & 16), !!(m & 32));
    const k = c.join(',');
    combos.set(k, c);
    maskKey[m] = k;
  }
  const multi = [...combos.entries()].filter(([, c]) => c.length > 1);
  const rows = 6 + Math.ceil(multi.length / 10);
  const index = new Map();
  if (!tm.exists(GROUND_KEY)) {
    const gt = tm.createCanvas(GROUND_KEY, 160, rows * 16);
    const ctx = gt.context;
    ctx.drawImage(src, 0, 0);
    const ktCanvas = tm.get(KT).getSourceImage();
    multi.forEach(([k, c], i) => {
      const idx = 60 + i;
      const x = (idx % 10) * 16, y = Math.floor(idx / 10) * 16;
      ctx.fillStyle = '#FCDFCD';
      ctx.fillRect(x, y, 16, 16);
      for (const t of c) ctx.drawImage(ktCanvas, (t % 10) * 16, Math.floor(t / 10) * 16, 16, 16, x, y, 16, 16);
    });
    gt.refresh();
  }
  multi.forEach(([k], i) => index.set(k, 60 + i));
  MASK_TILE = maskKey.map((k) => index.get(k) ?? combos.get(k)[0]);
}

const VARIANT = { 3: 6, 4: 7, 5: 8, 23: 25, 24: 26 };

// solid(x,y) sınır dışında true döndürmeli (zemin ekran dışına devam ediyor sayılır).
export function groundTileAt(solid, x, y) {
  const m = (solid(x, y - 1) ? 1 : 0) | (solid(x, y + 1) ? 2 : 0) | (solid(x - 1, y) ? 4 : 0)
    | (solid(x + 1, y) ? 8 : 0) | (solid(x - 1, y - 1) ? 16 : 0) | (solid(x + 1, y - 1) ? 32 : 0);
  let t = MASK_TILE[m];
  // Kenney örneğindeki gibi ara sıra toprak benekli varyant
  if (VARIANT[t] !== undefined && Math.abs((x * 73856093) ^ (y * 19349663)) % 7 === 0) t = VARIANT[t];
  return t;
}
