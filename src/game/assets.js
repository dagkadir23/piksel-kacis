// Ek çizimlerin (public/assets/extra, Ajan C) çözümlenmesi ve eksikler için yer tutucu dokular.
// Oyun her zaman TEX.<ad> anahtarını kullanır: C'nin dosyası (veya eş anlamlı anahtarı) varsa o,
// yoksa burada Kenney paletiyle çizilen yer tutucu. Böylece eksik çizim oyunu asla kırmaz.

export const TEX = {};

const PAL = {
  Y: '#FFBD20', O: '#CB815E', W: '#FFEFE3', B: '#2CC5F6', b: '#0197C6', D: '#434A5F',
  R: '#DC3439', r: '#FC683B', G: '#B6D53C', g: '#88AB14', T: '#D9A482', K: '#FCDFCD',
};

function paint(ctx, ox, oy, rows) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = PAL[row[x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}
const px = (ctx, x, y, c) => { ctx.fillStyle = PAL[c] || c; ctx.fillRect(x, y, 1, 1); };
const pad = (rows, top) => [...Array(top).fill(''), ...rows];

const SPECS = {
  coin: {
    aliases: ['altin', 'gold'], frames: 4, fps: 8,
    draw(ctx, ox, f) {
      const hw = [4, 3, 1, 3][f];
      for (let r = 0; r < 10; r++) {
        const dy = (r - 4.5) / 5;
        const w = Math.max(1, Math.round(hw * Math.sqrt(Math.max(0, 1 - dy * dy)) + 0.4));
        for (let x = 8 - w; x < 8 + w; x++) px(ctx, ox + x, 3 + r, (x === 8 + w - 1 || r === 9) ? 'O' : 'Y');
        if (hw >= 3 && r >= 2 && r <= 5) px(ctx, ox + 8 - w + 1, 3 + r, 'W');
      }
    },
  },
  gem: {
    aliases: ['elmas', 'diamond'], frames: 4, fps: 6,
    draw(ctx, ox, f) {
      paint(ctx, ox, 0, pad([
        '.....bbbbbb.....',
        '....bBWBBBBb....',
        '...bBWBBBBBBb...',
        '...bbbbbbbbbb...',
        '....bBBBBBBb....',
        '.....bBBBBb.....',
        '......bBBb......',
        '.......bb.......',
      ], 4));
      if (f === 1 || f === 3) px(ctx, ox + 12, 3, 'W');
      if (f === 2) { px(ctx, ox + 12, 2, 'W'); px(ctx, ox + 11, 3, 'W'); px(ctx, ox + 13, 3, 'W'); px(ctx, ox + 12, 4, 'W'); }
    },
  },
  heart: {
    aliases: ['kalp'], frames: 1,
    draw(ctx, ox) {
      paint(ctx, ox, 0, pad([
        '...RRR...RRR....',
        '..RWWRR.RRRRR...',
        '..RWRRRRRRRRR...',
        '..RRRRRRRRRRR...',
        '...RRRRRRRRR....',
        '....RRRRRRR.....',
        '.....RRRRR......',
        '......RRR.......',
        '.......R........',
      ], 3));
    },
  },
  spike: {
    aliases: ['spikes', 'diken'], frames: 1,
    draw(ctx, ox) {
      paint(ctx, ox, 0, pad([
        '..D....D....D...',
        '..D....D....D...',
        '.WDD..WDD..WDD..',
        '.WDD..WDD..WDD..',
        'WDDDDWDDDDWDDDD.',
        'WDDDDWDDDDWDDDD.',
        'DDDDDDDDDDDDDDDD',
      ], 9));
    },
  },
  button: {
    aliases: ['buton', 'switch'], frames: 2, noAnim: true,
    draw(ctx, ox, f) {
      paint(ctx, ox, 0, f === 0 ? pad([
        '......RRRR......',
        '.....RRRRRR.....',
        '....DDDDDDDD....',
        '...DDDDDDDDDD...',
        '...DDDDDDDDDD...',
      ], 11) : pad([
        '.....RRRRRR.....',
        '...DDDDDDDDDD...',
        '...DDDDDDDDDD...',
      ], 13));
    },
  },
  door: {
    aliases: ['kapi'], frames: 2, noAnim: true,
    draw(ctx, ox, f) {
      const rows = [];
      for (let y = 0; y < 16; y++) {
        if (f === 0) rows.push(y % 8 === 3 ? '..DOOOOOOOOOOD..' : (y % 8 === 6 ? '..DTTTTYTTTTTD..' : '..DTTTTTTTTTTD..'));
        else rows.push(y % 2 ? '..D..........D..' : '................');
      }
      paint(ctx, ox, 0, rows);
    },
  },
  flag: {
    aliases: ['finish', 'goal', 'bayrak', 'flag-finish', 'finish-flag', 'exit'], frames: 2, fps: 4,
    draw(ctx, ox, f) {
      const cloth = ['DWWDDWWDD', 'DWWDDWWDD', 'DDDWWDDWW', 'DDDWWDDWW', 'DWWDDWWDD', 'DWWDDWWDD'];
      for (let y = 1; y < 15; y++) px(ctx, ox + 3, y, 'D');
      cloth.forEach((row, i) => {
        for (let x = 1; x < row.length; x++) {
          const yy = 2 + i + (f === 1 && x > 4 ? 1 : 0);
          px(ctx, ox + 3 + x, yy, row[x] === 'D' ? 'D' : 'W');
        }
      });
      paint(ctx, ox, 14, ['..DDD...........', '.DDDDD..........']);
    },
  },
  checkpoint: {
    aliases: ['flag-checkpoint', 'kontrol', 'check'], frames: 2, noAnim: true,
    draw(ctx, ox, f) {
      for (let y = 1; y < 15; y++) px(ctx, ox + 3, y, 'D');
      const c = f === 0 ? 'T' : 'G';
      paint(ctx, ox, 2, [
        '....CCCCCC......', '....CCCCCCCC....', '....CCCCCCC.....', '....CCCCC.......', '....CC..........',
      ].map((r) => r.replace(/C/g, c)));
      paint(ctx, ox, 14, ['..DDD...........', '.DDDDD..........']);
    },
  },
  spring: {
    aliases: ['yay', 'trampoline'], frames: 2, noAnim: true,
    draw(ctx, ox, f) {
      paint(ctx, ox, 0, f === 0 ? pad([
        '...RRRRRRRRRR...',
        '...RRRRRRRRRR...',
        '....DDDDDDDD....',
        '.....D....D.....',
        '...TTTTTTTTTT...',
        '...TTTTTTTTTT...',
      ], 10) : pad([
        '...RRRRRRRRRR...',
        '...RRRRRRRRRR...',
        '....DDDDDDDD....',
        '.....D....D.....',
        '....DDDDDDDD....',
        '.....D....D.....',
        '....DDDDDDDD....',
        '.....D....D.....',
        '.....D....D.....',
        '...TTTTTTTTTT...',
        '...TTTTTTTTTT...',
      ], 5));
    },
  },
  crate: {
    aliases: ['box', 'kutu', 'breakable'], frames: 1,
    draw(ctx, ox) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          let c = 'T';
          if (x === 0 || y === 0 || x === 15 || y === 15) c = 'O';
          else if (x === 1 || y === 1 || x === 14 || y === 14) c = 'T';
          else if (x === 2 || y === 2 || x === 13 || y === 13 || x === y || x === 15 - y) c = 'O';
          px(ctx, ox + x, y, c);
        }
      }
    },
  },
  faller: {
    aliases: ['falling-platform', 'platform-fall', 'dusen'], frames: 1,
    draw(ctx, ox) {
      paint(ctx, ox, 0, [
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'TTTTTTTTTTTTTTTT',
        'TTTOTTTTTTTOTTTT',
        'TTOTTTTTTTOTTTTT',
        '.TTTTTTTTTTTTTT.',
        '..OO......OO....',
      ]);
    },
  },
  mover: {
    aliases: ['moving-platform', 'platform-move', 'platform'], frames: 1,
    draw(ctx, ox) {
      paint(ctx, ox, 0, [
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'DDDDDDDDDDDDDDDD',
        'DTTTTTTTTTTTTTTD',
        'DTWTTTTTTTTTTWTD',
        'DDDDDDDDDDDDDDDD',
      ]);
    },
  },
  chaser: {
    aliases: ['monster', 'canavar'], frames: 2, fps: 5, w: 32, h: 32,
    draw(ctx, ox, f) {
      const cy = 17 + (f ? 1 : 0);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const dx = (x - 15.5) / 14.5, dy = (y - cy) / 13.5;
          if (dx * dx + dy * dy <= 1) px(ctx, ox + x, y, 'D');
        }
      }
      // gözler
      paint(ctx, ox, cy - 9, [
        '..................WWW..WWW......',
        '..................WRW..WRW......',
        '..................WWW..WWW......',
      ]);
      // ağız + dişler
      const open = f ? 7 : 5;
      for (let y = 0; y < open; y++) for (let x = 14; x < 30 - (y === 0 || y === open - 1 ? 2 : 0); x++) px(ctx, ox + x, cy + y - 1, 'R');
      for (let x = 15; x < 28; x += 3) { px(ctx, ox + x, cy - 1, 'W'); px(ctx, ox + x + 1, cy + open - 2, 'W'); }
      // ayaklar
      for (const fx of [7, 19]) for (let x = fx; x < fx + 5; x++) px(ctx, ox + x, 31 - (f && fx === 7 ? 1 : 0), 'D');
    },
  },
  sign: {
    aliases: ['tabela'], frames: 1,
    draw(ctx, ox) {
      paint(ctx, ox, 0, pad([
        '..OOOOOOOOOOOO..',
        '..OTTTTTTTTTTO..',
        '..OTDDTDDDTDTO..',
        '..OTTTTTTTTTTO..',
        '..OTDDDTDDTTTO..',
        '..OTTTTTTTTTTO..',
        '..OOOOOOOOOOOO..',
        '.......OO.......',
        '.......OO.......',
        '.......OO.......',
        '.......OO.......',
        '......OOOO......',
      ], 4));
    },
  },
};

function makePlaceholder(scene, key, spec) {
  const w = spec.w || 16, h = spec.h || 16, n = spec.frames || 1;
  const tex = scene.textures.createCanvas(key, w * n, h);
  for (let f = 0; f < n; f++) spec.draw(tex.context, f * w, f);
  tex.refresh();
  scene.textures.addSpriteSheet(key, tex, { frameWidth: w, frameHeight: h });
}

export function frameCount(scene, key) {
  const t = scene.textures.get(key);
  return t ? Math.max(1, t.frameTotal - 1) : 1;
}

// Manifest'teki her spritesheet için döngü animasyonu (sözleşme §6) + eksikler için yer tutucu.
export function setupAssets(scene, manifest) {
  const tm = scene.textures;
  for (const s of manifest?.spritesheets || []) {
    if (!s?.key || !tm.exists(s.key) || scene.anims.exists(s.key)) continue;
    const n = Math.min(s.frames || frameCount(scene, s.key), frameCount(scene, s.key));
    if (n > 1) {
      scene.anims.create({
        key: s.key, frames: scene.anims.generateFrameNumbers(s.key, { start: 0, end: n - 1 }),
        frameRate: s.fps || 8, repeat: -1,
      });
    }
  }
  for (const [name, spec] of Object.entries(SPECS)) {
    const found = [name, ...spec.aliases].find((k) => tm.exists(k));
    if (found) { TEX[name] = found; continue; }
    makePlaceholder(scene, name, spec);
    TEX[name] = name;
    if (spec.frames > 1 && !spec.noAnim && !scene.anims.exists(name)) {
      scene.anims.create({
        key: name, frames: scene.anims.generateFrameNumbers(name, { start: 0, end: spec.frames - 1 }),
        frameRate: spec.fps || 8, repeat: -1,
      });
    }
  }
  // Parçacık / UI için düz beyaz kare
  if (!tm.exists('px')) {
    const t = tm.createCanvas('px', 2, 2);
    t.context.fillStyle = '#ffffff';
    t.context.fillRect(0, 0, 2, 2);
    t.refresh();
  }
  // Kenney düşman/oyuncu animasyonları
  const A = (key, frames, fps) => {
    if (!scene.anims.exists(key)) scene.anims.create({ key, frames: frames.map((f) => ({ key: 'kenney', frame: f })), frameRate: fps, repeat: -1 });
  };
  A('e-bee', [51, 52], 10);
  A('e-fly', [53, 54], 10);
  A('e-grub', [55, 56], 4);
}

// Oyuncu doku anahtarı + kare tablosu [ayakta, adım/zıplama, ayakta2, silahsız ayakta, silahsız adım]
export function playerFrames(scene, skin) {
  const key = `player-${skin}`;
  if (scene.textures.exists(key) && frameCount(scene, key) >= 5) return { key, f: [0, 1, 2, 3, 4] };
  return { key: 'kenney', f: [40, 41, 42, 45, 46] };
}

export function playLoop(sprite, key) {
  if (sprite.scene.anims.exists(key)) sprite.play(key);
  return sprite;
}
