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
  // NONE: tuvalin CSS boyutunu kendimiz tam cihaz pikseli katına ayarlıyoruz (cssBoyut); FIT kesirli ölçek uygulayıp piksel sanatını bulandırıyordu
  scale: { mode: Phaser.Scale.NONE },
  input: { activePointers: 4 },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  scene: [...gameScenes, ...metaScenes],
});

// Tuval iç boyutu (cihaz pikseli) = CSS boyutu × k: 1 tuval pikseli tam 1 ekran pikseli, ek ölçekleme yok. Ortalanır (piksele hizalı).
function cssBoyut() {
  const c = game.canvas; if (!c) return;
  const cw = window.innerWidth, ch = window.innerHeight, k = RES.k || 1;
  const w = RES.devW / k, h = RES.devH / k;
  c.style.position = 'absolute'; c.style.margin = '0';
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  c.style.left = `${Math.round(((cw - w) / 2) * k) / k}px`; c.style.top = `${Math.round(((ch - h) / 2) * k) / k}px`;
}
game.scale.on('resize', cssBoyut);
cssBoyut();
katmanKur(game); // kabuk yokken sahte reklam/satın alma arayüzü

// Döndürme/yeniden boyutlandırma: RES değiştiyse tuvali güncelle; sahneler 'resize' olayında kendini kurar.
let bekle = 0;
const yeniden = () => {
  clearTimeout(bekle);
  bekle = setTimeout(() => { if (resHesapla()) game.scale.setGameSize(RES.devW, RES.devH); cssBoyut(); }, 250); // Android sistem çubukları art arda resize üretir; sahne yeniden kurulumları tek seferde olsun
};
window.addEventListener('resize', yeniden);
window.addEventListener('orientationchange', yeniden);
// Yalnızca geliştirmede ya da test derlemesinde (VITE_TEST_HOOK=1); üretimde kapalı
if (import.meta.env.DEV || import.meta.env.VITE_TEST_HOOK === "1") { window.__game = game; window.__RES = RES; }
