# Yarım kalan işler (2026-11-27, kullanım limiti nedeniyle durduruldu)

Kaldığı yerden devam için sırayla:

## Bitti
- Dünyaya göre 4 katmanlı paralaks arka plan + gün saati + titremesiz kamera (commit 8a323d9, pushlandı).

## Yarım kaldı (ajanlar WIP commit attı ya da atmaya çalıştı — `git log` ve `git status` ile kontrol et)
1. **Expo'ya taşıma** — `expo/`, `scripts/tek-dosya.mjs`, `src/game/haptics.js` köprüsü, `npm run build:expo`, `apk:expo`.
   WIP 88d4dab: tek dosya oyun.html (doğrulandı), Expo SDK 58.1 uygulaması (`npx expo export` geçti). Kalan: `npm run apk:expo:demo` gradle 9.4.1 indirirken takıldı (yavaş ağ) → ya bekle ya da apk-expo.mjs'de prebuild sonrası distributionUrl'yi ~/.gradle/wrapper/dists'teki hazır 9.5.0/9.7.1'e çevir; JDK 17 uyumu ve expo-navigation-bar immersive cihazda doğrulanmadı; adb denemesi yok.
2. **Oyun içi para kazanma** (sözleşme `docs/YEREL-KOPRU.md`) — `src/platform/yerel.js`, `src/platform/sunucu.js`, Devam Et (reklam/elmas), ödüllü reklam yerleri + günlük sınır, geçiş reklamı kuralları, 6+ yeni karakter (`scripts/cizim-karakter.py`), mağaza sekmeleri (Karakterler/Paketler/Ücretsiz) + başlangıç paketi, profil (takma ad), sıralama ekranı, menü düğmeleri.
   Yapılan: yalnızca 8 karakter sprite'ı (4d90111: tilki, kedi, kurbaga, robot, ninja, astronot, ejderha, sovalye; scripts/cizim-karakter.py, önizleme docs/para-onizleme/karakterler.png). Geri kalan her şey yapılmadı.
   Ajanın planı: save.js SAVE_VERSION=3 (profil, reklam gün sayaçları + son geçiş zamanı, satin tokenlar/kalici, teklif, stats.playMs, sunucu kuyruk/önbellek); yeni meta/reklam.js (günde 12, elmas 3/gün, geçiş kuralı), meta/devam.js (10/20/40 elmas), meta/satin.js (token tekrar ödül vermez); Game.js fail() → devam teklifi, son zemin konumu + tam can + 2,5 sn dokunulmazlık, kovalayanı geri it, süre dolumunda devam yok; sahneler Katman (sahte reklam/satın alma), Devam, Profile, Leaderboard; Shop yeniden; sandıkta "reklamla anahtar". Önce: üst sahne dokunmayı alt sahneye sızdırıyor mu dene.
   Önerilen fiyatlar: tilki 1200, kedi 1500, kurbaga 1800 altın; robot 60, ninja 80, astronot 100 elmas; ejderha 400, sovalye 500 elmas (ikisi karakter_paketi ile de); baslangic_paketi robot/ninja/astronot/purple'dan birini verir.
3. **Profil/sıralama sunucusu** — `server/` (PHP 8 + SQLite). WIP 6028817 (+ dosyaların bir kısmı 88d4dab'ye karışmış): index.php yönlendirici (+ GET /saglik), db.php (WAL, user_version göç), kimlik.php (token SHA-256, hız sınırları), dogrulama/kufur.php, islemler.php (5 uç), arac.php CLI. HİÇ ÇALIŞTIRILMADI.
   Kalan: `php -l` (PHP 8.5.13 yerelde var), server/veri/.gitkeep, server/test.mjs (`php -S 127.0.0.1:8099 -t server/public`), server/KURULUM.md, hata düzeltme. VPS'e kurulmadı; piksel.ziatstudio.com DNS'i yok.
   Sözleşme notları: aynı cihazla /kayit yeni token üretir (istemci yeniden kaydetmeli); ek alanlar adDegisti/adSebep/mevcut; hata kodları bolum-atlama, sure-kisa, cok-istek, yetkisiz, bulunamadi; bölüm geçmemiş oyuncu sira=null; Bearer'sız okuma IP başına 120/dk.

## Sırada (henüz başlanmadı)
4. **Expo tarafı reklam + satın alma**: AdMob (Google test kimlikleri) + Google Play Billing, köprü `docs/YEREL-KOPRU.md` §1. Expo Go'da reklam çalışmaz → geliştirme APK'sı.
5. **Arkadaş sistemi + hayalet yarışı**: sözleşme `docs/ARKADAS-HAYALET.md` (sunucu uçları + oyun içi). Gerçek zamanlı ortak oyun YAPILMAYACAK (kullanıcı kararı).
6. Sunucuyu VPS'e kurma (kullanıcı onayıyla), gerçek AdMob/Play kimlikleri, satın alma sunucu doğrulaması.
7. Hepsi bitince: Expo APK'yı yeniden derle, telefonda dene, push.

Kural: işler alt ajanlara verilir (Sonnet, net dosya sahipliği, ajanlar push etmez; ana oturum doğrular ve push eder).
