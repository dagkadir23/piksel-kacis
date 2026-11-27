# Yarım kalan işler (2026-11-27, kullanım limiti nedeniyle durduruldu)

Kaldığı yerden devam için sırayla:

## Bitti
- Dünyaya göre 4 katmanlı paralaks arka plan + gün saati + titremesiz kamera (commit 8a323d9, pushlandı).

## Yarım kaldı (ajanlar WIP commit attı ya da atmaya çalıştı — `git log` ve `git status` ile kontrol et)
1. **Expo'ya taşıma** — `expo/`, `scripts/tek-dosya.mjs`, `src/game/haptics.js` köprüsü, `npm run build:expo`, `apk:expo`.
   WIP 88d4dab: tek dosya oyun.html (doğrulandı), Expo SDK 58.1 uygulaması (`npx expo export` geçti). Kalan: `npm run apk:expo:demo` gradle 9.4.1 indirirken takıldı (yavaş ağ) → ya bekle ya da apk-expo.mjs'de prebuild sonrası distributionUrl'yi ~/.gradle/wrapper/dists'teki hazır 9.5.0/9.7.1'e çevir; JDK 17 uyumu ve expo-navigation-bar immersive cihazda doğrulanmadı; adb denemesi yok.
2. **Oyun içi para kazanma** (sözleşme `docs/YEREL-KOPRU.md`) — `src/platform/yerel.js`, `src/platform/sunucu.js`, Devam Et (reklam/elmas), ödüllü reklam yerleri + günlük sınır, geçiş reklamı kuralları, 6+ yeni karakter (`scripts/cizim-karakter.py`), mağaza sekmeleri (Karakterler/Paketler/Ücretsiz) + başlangıç paketi, profil (takma ad), sıralama ekranı, menü düğmeleri.
3. **Profil/sıralama sunucusu** — `server/` (PHP 8 + SQLite), `server/test.mjs`, `server/KURULUM.md`. VPS'e henüz kurulmadı; alan adı (piksel.ziatstudio.com) DNS'i yok.

## Sırada (henüz başlanmadı)
4. **Expo tarafı reklam + satın alma**: AdMob (Google test kimlikleri) + Google Play Billing, köprü `docs/YEREL-KOPRU.md` §1. Expo Go'da reklam çalışmaz → geliştirme APK'sı.
5. **Arkadaş sistemi + hayalet yarışı**: sözleşme `docs/ARKADAS-HAYALET.md` (sunucu uçları + oyun içi). Gerçek zamanlı ortak oyun YAPILMAYACAK (kullanıcı kararı).
6. Sunucuyu VPS'e kurma (kullanıcı onayıyla), gerçek AdMob/Play kimlikleri, satın alma sunucu doğrulaması.
7. Hepsi bitince: Expo APK'yı yeniden derle, telefonda dene, push.

Kural: işler alt ajanlara verilir (Sonnet, net dosya sahipliği, ajanlar push etmez; ana oturum doğrular ve push eder).
