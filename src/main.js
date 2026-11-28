// Giriş noktası. Sahne listesi docs/SOZLESME.md §2'deki sahne anahtarlarıyla eşleşir.
// Tuval cihaz pikselinde (src/res.js); sahneler mantıksal koordinatı kamera zoom'u ile ekrana oturtur.
import Phaser from 'phaser';
import '@fontsource/tiny5/latin-ext-400.css';
import '@fontsource/tiny5/latin-400.css';
import { RES, resHesapla } from './res.js';
import { gameScenes } from './game/index.js';
import { metaScenes, katmanKur } from './ui/index.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'oyun',
  backgroundColor: '#FCDFCD',
  pixelArt: true,
  roundPixels: true,
  width: RES.devW,
  height: RES.devH,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  scene: [...gameScenes, ...metaScenes],
});

katmanKur(game); // kabuk yokken sahte reklam/satın alma arayüzü

// Döndürme/yeniden boyutlandırma: RES değiştiyse tuvali güncelle; sahneler 'resize' olayında kendini kurar.
let bekle = 0;
const yeniden = () => {
  clearTimeout(bekle);
  bekle = setTimeout(() => { if (resHesapla()) game.scale.setGameSize(RES.devW, RES.devH); }, 80);
};
window.addEventListener('resize', yeniden);
window.addEventListener('orientationchange', yeniden);
// Yalnızca geliştirmede ya da test derlemesinde (VITE_TEST_HOOK=1); üretimde kapalı
if (import.meta.env.DEV || import.meta.env.VITE_TEST_HOOK === "1") { window.__game = game; window.__RES = RES; }
