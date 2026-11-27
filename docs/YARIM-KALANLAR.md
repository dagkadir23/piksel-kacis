# Yarım kalan işler (2026-11-27, kullanım limiti nedeniyle durduruldu)

Kaldığı yerden devam için sırayla:

## Bitti
- Dünyaya göre 4 katmanlı paralaks arka plan + gün saati + titremesiz kamera (commit 8a323d9, pushlandı).

## Yarım kaldı (ajanlar WIP commit attı ya da atmaya çalıştı — `git log` ve `git status` ile kontrol et)
1. **Expo'ya taşıma** — `expo/`, `scripts/tek-dosya.mjs`, `src/game/haptics.js` köprüsü, `npm run build:expo`, `apk:expo`.
   Kalan: tek dosya oyun.html doğrulaması, Expo uygulaması (WebView, yatay, tam ekran, geri tuşu, titreşim), yerel APK `apk/PikselKacis-expo-demo-v0.3.0.apk`.
2. **Oyun içi para kazanma** (sözleşme `docs/YEREL-KOPRU.md`) — `src/platform/yerel.js`, `src/platform/sunucu.js`, Devam Et (reklam/elmas), ödüllü reklam yerleri + günlük sınır, geçiş reklamı kuralları, 6+ yeni karakter (`scripts/cizim-karakter.py`), mağaza sekmeleri (Karakterler/Paketler/Ücretsiz) + başlangıç paketi, profil (takma ad), sıralama ekranı, menü düğmeleri.
3. **Profil/sıralama sunucusu** — `server/` (PHP 8 + SQLite), `server/test.mjs`, `server/KURULUM.md`. VPS'e henüz kurulmadı; alan adı (piksel.ziatstudio.com) DNS'i yok.

## Sırada (henüz başlanmadı)
4. **Expo tarafı reklam + satın alma**: AdMob (Google test kimlikleri) + Google Play Billing, köprü `docs/YEREL-KOPRU.md` §1. Expo Go'da reklam çalışmaz → geliştirme APK'sı.
5. **Arkadaş sistemi + hayalet yarışı**: sözleşme `docs/ARKADAS-HAYALET.md` (sunucu uçları + oyun içi). Gerçek zamanlı ortak oyun YAPILMAYACAK (kullanıcı kararı).
6. Sunucuyu VPS'e kurma (kullanıcı onayıyla), gerçek AdMob/Play kimlikleri, satın alma sunucu doğrulaması.
7. Hepsi bitince: Expo APK'yı yeniden derle, telefonda dene, push.

Kural: işler alt ajanlara verilir (Sonnet, net dosya sahipliği, ajanlar push etmez; ana oturum doğrular ve push eder).
