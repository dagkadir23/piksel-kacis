// Çözünürlük: tuval cihazın gerçek pikselinde çizilir (devicePixelRatio dahil, yükseklik en fazla MAX_DEV_H).
// Mantıksal koordinatlar değişmez: UI sahneleri RES.h (270) yükseklik × RES.w (480–640) alanında çalışır,
// ana kamera uiZoom ile bu alanı ekrana oturtur. Game sahnesi tam sayı gameZoom kullanır (≈12 karo satırı).
import Phaser from 'phaser';
import { VIEW_H, TILE } from './config.js';

const MAX_DEV_H = 1440;
const OYUN_SATIR = 12;

export const RES = {
  w: 480, h: VIEW_H,   // mantıksal UI alanı
  devW: 480, devH: VIEW_H, // tuval (cihaz pikseli)
  uiZoom: 1, gameZoom: 1,
  k: 1,    // cihaz pikseli / CSS pikseli (tuvalin CSS boyutu = devW / k)
  key: '',
};

// Pencere boyutundan RES'i hesaplar; bir şey değiştiyse true döner.
export function resHesapla() {
  const cw = Math.max(1, window.innerWidth), ch = Math.max(1, window.innerHeight);
  const dpr = window.devicePixelRatio || 1;
  const k = Math.max(0.5, Math.min(dpr, MAX_DEV_H / ch));
  // floor: tuval hiçbir zaman ekrandan büyük olmaz; tarayıcı/WebView ek (bulanık) yeniden ölçekleme yapmaz
  const devW = Math.max(1, Math.floor(cw * k + 1e-6)), devH = Math.max(1, Math.floor(ch * k + 1e-6));
  const w = Math.round(Math.min(640, Math.max(480, VIEW_H * (cw / ch))));
  const uiZoom = Math.min(devH / VIEW_H, devW / w);
  const gameZoom = Math.max(1, Math.round(devH / (OYUN_SATIR * TILE)));
  const key = `${devW}x${devH}:${w}`;
  if (key === RES.key) return false;
  Object.assign(RES, { w, devW, devH, uiZoom, gameZoom, k, key });
  return true;
}
resHesapla();

// UI sahnesinin ana kamerasını mantıksal RES.w × RES.h alanına oturtur (kalan kenarlar boş kalır).
export function fitUiCamera(scene) {
  const cam = scene.cameras.main;
  const z = RES.uiZoom;
  const vw = Math.min(RES.devW, Math.round(RES.w * z)), vh = Math.min(RES.devH, Math.round(RES.h * z));
  cam.setViewport(Math.floor((RES.devW - vw) / 2), Math.floor((RES.devH - vh) / 2), vw, vh);
  cam.setZoom(z);
  cam.centerOn(RES.w / 2, RES.h / 2);
  return cam;
}

// Dokunuş/işaretçi konumunu sahnenin mantıksal (dünya) koordinatına çevirir.
const _nokta = new Phaser.Math.Vector2();
export function mantiksal(scene, x, y, out = _nokta) {
  return scene.cameras.main.getWorldPoint(x, y, out);
}
// İşaretçinin basıldığı yerden uzaklığı, mantıksal piksel cinsinden.
export function surukleme(scene, p) {
  return p.getDistance() / (scene.cameras.main.zoom || 1);
}

// Tüm Text nesneleri o sahnenin kamera zoom'u kadar çözünürlükte çizilir (tek yer: bu yama).
// Böylece yazı dokusunun her pikseli bir cihaz pikseline denk gelir, büyütme bulanıklığı olmaz.
const Fab = Phaser.GameObjects.GameObjectFactory.prototype;
if (!Fab.__resYamasi) {
  const asil = Fab.text;
  Fab.text = function (x, y, text, style) {
    const z = this.scene?.cameras?.main?.zoom || 1;
    return asil.call(this, x, y, text, { ...(style || {}), resolution: Math.min(8, Math.max(1, z)) });
  };
  Fab.__resYamasi = true;
}
