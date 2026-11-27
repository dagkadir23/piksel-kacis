// Giriş noktası. Sahne listesi docs/SOZLESME.md §2'deki sahne anahtarlarıyla eşleşir.
import Phaser from 'phaser';
import '@fontsource/pixelify-sans/latin-ext-400.css';
import '@fontsource/pixelify-sans/latin-ext-700.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import { VIEW_H } from './config.js';
import { gameScenes } from './game/index.js';
import { metaScenes } from './ui/index.js';

function viewWidth() {
  const r = window.innerWidth / Math.max(1, window.innerHeight);
  return Math.round(Math.min(640, Math.max(480, VIEW_H * r)));
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'oyun',
  backgroundColor: '#FCDFCD',
  pixelArt: true,
  roundPixels: true,
  width: viewWidth(),
  height: VIEW_H,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  scene: [...gameScenes, ...metaScenes],
});

window.addEventListener('resize', () => game.scale.setGameSize(viewWidth(), VIEW_H));
if (import.meta.env.DEV) window.__game = game;
