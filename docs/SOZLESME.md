# Piksel Kaçış — Ajanlar Arası Sözleşme

Yatay (landscape) mobil 2D platform oyunu. Phaser 3.90 + Vite 6 + Capacitor 6 (JDK 17, `npm run apk`).
Görsel: Kenney "Pixel Line Platformer" (CC0, 16px, `public/assets/kenney/tilemap_packed.png`, 10×6 karo).
Karo numaraları: `docs/karo-numaralari.png`. Örnek görünüm: `docs/kenney-sample.png`.
Arka plan rengi `#FCDFCD`. UI yazı tipi: `"Pixelify Sans"` (Türkçe karakter destekli). Tüm oyuncuya görünen metin TÜRKÇE.
Tasarım: sade, temiz piksel; gradient/neon/parlama efekti yok.

## 1. Dosya sahipliği (paralel çalışma kuralı)

| Alan | Sahibi | Klasör |
|---|---|---|
| Oynanış motoru | Ajan A (oyun) | `src/game/**` |
| Meta sistemler + menüler | Ajan B (meta) | `src/meta/**`, `src/ui/**` |
| Ek çizimler + seviyeler | Ajan C (içerik) | `public/assets/extra/**`, `src/levels/**`, `scripts/seviye-*.mjs`, `scripts/cizim-*.py` |
| Ortak | Ana oturum | `src/main.js`, `src/config.js`, `src/bus.js`, `docs/SOZLESME.md`, `package.json` |

- Başkasının klasörüne YAZMA. Ortak dosyada değişiklik gerekiyorsa en küçük değişikliği yap ve raporunda belirt.
- git: sadece kendi dosyalarını `git add <yol>` et, `git add -A` YOK, `git pull/rebase/reset` YOK. Commit mesajı Türkçe, sonuna `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push etme; ana oturum push eder.
- Testler kısa ve hedefli: `npx vite build` + kendi alanın için tek bir duman testi yeter.

## 2. Sahneler

| Anahtar | Sahibi | Açıklama |
|---|---|---|
| `Boot` | A | Yazı tipini bekler, `Preload`'a geçer |
| `Preload` | A | Tüm görselleri yükler (Kenney + `public/assets/extra/manifest.json`), animasyonları tanımlar, sonra `scene.start('Menu')` |
| `Game` | A | `scene.start('Game', { levelId: 1 })` ile başlar. Kendi içinde `Hud` sahnesini paralel açar |
| `Hud` | A | Oyun içi: dokunmatik butonlar (sol/sağ, zıpla, ateş), altın/elmas sayacı, süre, can, duraklat |
| `Menu` | B | Ana menü: Oyna, Bölümler, Görevler, Mağaza, Günlük ödül, ayarlar |
| `LevelSelect` | B | Bölüm haritası (kilitli/açık, yıldız=elmas) |
| `Result` | B | `scene.start('Result', payload)` — `level:complete` yükü + `failed:true` olabilir. Ödül dağıtır, sonraki/tekrar/menü |
| `Quests`, `Shop`, `Daily`, `Chest` vb. | B | İstediği kadar sahne |

`src/game/index.js` → `export const gameScenes = [Boot, Preload, Game, Hud]`
`src/ui/index.js` → `export const metaScenes = [Menu, LevelSelect, Result, ...]`

## 3. Olaylar (`import { bus } from '../bus.js'`)

| Olay | Yayınlayan | Yük |
|---|---|---|
| `level:start` | A | `{ levelId }` |
| `level:complete` | A | `{ levelId, coins, coinsTotal, gems: [0,2], gemsTotal, kills, timeMs, deaths, damageTaken }` |
| `level:fail` | A | `{ levelId, reason: 'dead'|'caught'|'fell', coins, timeMs }` |
| `stat` | A | `{ type: 'coin'|'gem'|'kill'|'jump'|'shoot'|'stomp'|'button'|'death', n: 1, enemy?: 'grub'|'bee'|'fly'|'chaser' }` |
| `save:changed` | B | `{}` (HUD/menü yenilensin) |

Akış: Game bitince `bus.emit('level:complete', p)` sonra `this.scene.stop('Hud'); this.scene.start('Result', p)`.
Ölümde: oyuncu 3 cana sahip; can bitince `level:fail` + `Result` (`failed:true`). Kontrol noktası (bayrak) varsa oradan devam.

## 4. Kayıt (`src/meta/save.js`, sahibi B — A yalnızca şu fonksiyonları kullanır)

```js
getSave()            // { coins, gems, levels: {1:{done,gems:[...],bestMs}}, skin:'blue', settings:{sound,music,haptics}, ... }
getSkin()            // 'blue' | 'green' | 'red' | 'yellow' | ... — oyuncu doku anahtarı: `player-${skin}`
getSetting(key)      // 'sound' | 'music' | 'haptics' → boolean
isLevelUnlocked(id)
```

## 5. Seviye formatı (`src/levels/level-001.json` … `level-150.json`)

Yükleme: `import.meta.glob('../levels/*.json', { eager: true })` (A).

```json
{
  "id": 1,
  "name": "İlk Adımlar",
  "world": 1,
  "mode": "normal",
  "timeLimit": 0,
  "player": { "blaster": false, "doubleJump": false },
  "hint": "Sağa koş, boşluklardan zıpla!",
  "grid": [
    "..............................",
    "P...c.c.c......E..............",
    "#########...########====...###"
  ],
  "objects": [
    { "type": "mover", "x": 12, "y": 9, "w": 3, "path": [[12,9],[18,9]], "speed": 40 },
    { "type": "button", "x": 20, "y": 13, "id": "b1", "durationMs": 6000 },
    { "type": "door", "x": 26, "y": 11, "h": 3, "button": "b1" },
    { "type": "chaser", "startDelayMs": 1500, "speed": 95 },
    { "type": "sign", "x": 3, "y": 13, "text": "Zıpla!" }
  ]
}
```

- `grid`: satırlar yukarıdan aşağı, tüm satırlar aynı uzunlukta. Yükseklik `LEVEL_ROWS` = 17 satır. Genişlik serbest (demo 80–160, tam oyun 120–300 karo).
- `mode`: `normal` | `chase` (soldan kovalayan canavar, durmadan koşturur) | `timed` (`timeLimit` saniye).
- Karakter göstergesi:

| Kar. | Anlam | Kar. | Anlam |
|---|---|---|---|
| `.` | boş | `#` | katı zemin (otomatik kenar karosu) |
| `=` | tek yönlü yüzen platform (alttan geçilir) | `^` | diken (öldürür) |
| `P` | oyuncu başlangıcı | `E` | bitiş bayrağı/kapısı |
| `K` | kontrol noktası | `c` | altın |
| `d` | elmas (seviye başına tam 3, biri gizli/zor) | `h` | can (kalp) |
| `g` | tırtıl (yerde yürür, kenarda döner, üstüne zıplanırsa ölür) | `b` | arı (yatay devriye uçar) |
| `f` | sinek (dikey sinüs uçar) | `s` | yay (yüksek zıplatır) |
| `x` | kırılabilir kutu (ateşle kırılır, içinden altın) | `t` `m` `r` `v` `n` | süs: ağaç, mantar, lale, filiz, çit (çarpışmasız) |

- `objects`: `mover` (hareketli platform, `path` karo koordinatı, `speed` px/s, ileri-geri), `faller` (basınca 0.5 sn sonra düşen platform), `button` (basınca `durationMs` süresince bağlı `door` açılır, ekranda geri sayım), `door`, `chaser` (kovalayan dev canavar), `sign` (ipucu yazısı).
- Fizik sınırları `src/config.js` → `PHYS`: tek zıplama 3 karo yukarı / 4 karo boşluk; çift zıplama 5 karo yukarı / 6 karo boşluk. Seviyeler bu sınırlarda geçilebilir olmalı (`npm run levels:check`).

## 6. Ek çizimler (`public/assets/extra/`, sahibi C)

Kenney setinde olmayanlar aynı stilde (16px, aynı palet, 1px koyu çizgi yok — Kenney gibi düz renk blokları) çizilir:
altın (4 kare dönme), elmas (4 kare parıltı), diken, buton (yukarı/basılı), kapı (kapalı/açık), bitiş bayrağı (2 kare), kontrol noktası bayrağı, yay (2 kare), kırılabilir kutu, kalp, düşen platform, hareketli platform parçası, kovalayan canavar (32×32, 2–4 kare), oyuncu renk varyantları (`player-blue` = orijinal karo 40,41,42,45,46 + `player-green`, `player-red`, `player-yellow`, `player-purple`), sandık (kapalı/açık), UI ikonları (altın, elmas, kalp, kilit, yıldız, duraklat, ok sol/sağ, zıpla, ateş, ses, görev, mağaza, hediye).

`public/assets/extra/manifest.json`:
```json
{
  "spritesheets": [ { "key": "coin", "file": "coin.png", "frameWidth": 16, "frameHeight": 16, "frames": 4, "fps": 8 } ],
  "images": [ { "key": "icon-coin", "file": "icon-coin.png" } ]
}
```
Preload (A) manifest'teki her spritesheet için `key` dokusunu ve `key` adlı döngü animasyonunu kurar. Dosya henüz yoksa A geçici olarak `Graphics` ile yer tutucu üretir — oyun eksik çizim yüzünden kırılmaz.
