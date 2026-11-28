// Ortak sabitler. Fizik değerleri seviye tasarımı ve doğrulayıcı (scripts/seviye-dogrula.mjs) için bağlayıcıdır.
export const TILE = 16;
export const VIEW_H = 270;            // mantıksal yükseklik (px); genişlik ekran oranına göre 480–640
export const LEVEL_ROWS = 17;         // seviye yüksekliği (karo)

// Oyuncu fiziği — bu değerlere göre: tek zıplama ≈ 3 karo yükseklik, çift zıplama ≈ 5 karo,
// koşarak tek zıplamayla en fazla 4 karo boşluk, çift zıplamayla 6 karo boşluk aşılır.
export const PHYS = {
  gravity: 900,
  runSpeed: 130,
  jumpVel: 320,       // ölçülen tek zıplama ≈ 3.3 karo (300 iken 47px kalıyordu, 3 karoluk duvar aşılamıyordu)
  doubleJumpVel: 260,
  coyoteMs: 90,
  jumpBufferMs: 110,
  maxJumpUp: 3,       // karo
  maxDoubleJumpUp: 5, // karo
  maxGap: 4,          // karo
  maxDoubleGap: 6,    // karo
};

// Özelliklerin hangi bölümde açıldığı (tam oyun). Demo 1–5 bunların hepsini sırayla tanıtır.
// Oyun kodu bir özelliği yalnızca seviyede o nesne varsa çalıştırır; bu tablo eğitim ipuçları,
// seviye üretici ve "yeni özellik açıldı" ekranı içindir.
export const UNLOCKS = [
  { level: 1, key: 'run',       ad: 'Koş ve zıpla' },
  { level: 1, key: 'coin',      ad: 'Altın topla' },
  { level: 2, key: 'doubleJump', ad: 'Çift zıplama' },
  { level: 2, key: 'grub',      ad: 'Tırtıl: üstüne zıpla' },
  { level: 2, key: 'gem',       ad: 'Gizli elmaslar' },
  { level: 3, key: 'mover',     ad: 'Hareketli platform' },
  { level: 3, key: 'bee',       ad: 'Arı' },
  { level: 4, key: 'blaster',   ad: 'Silah: canavarları vur' },
  { level: 4, key: 'fly',       ad: 'Sinek' },
  { level: 5, key: 'button',    ad: 'Süreli buton ve kapı' },
  { level: 5, key: 'chaser',    ad: 'Kovalayan canavar' },
];

export const SAVE_KEY = 'pikselkacis.save.v1';

// Demo derlemesi: VITE_MAX_LEVEL=5 ile yalnızca ilk N bölüm pakete girer (npm run build:demo).
export const MAX_LEVEL = Number(import.meta.env?.VITE_MAX_LEVEL) || Infinity;

// Oyun sürümü (package.json; vite.config.js define ile gömülür)
export const SURUM = typeof __SURUM__ !== 'undefined' ? __SURUM__ : 'dev';

// Sade sürüm (VITE_SADE=1): sunucusuz, reklamsız, gerçek parasız. Sunucu/reklam/satın alma kodu yerinde kalır, bayrakla kapanır.
// "Hepsi açık" sürümü (VITE_HEPSI_ACIK=1) sade sürümün aynısıdır; ek olarak her şey açık ve bol altın/elmas gelir.
export const HEPSI_ACIK = import.meta.env?.VITE_HEPSI_ACIK === '1';
export const SADE = HEPSI_ACIK || import.meta.env?.VITE_SADE === '1';
