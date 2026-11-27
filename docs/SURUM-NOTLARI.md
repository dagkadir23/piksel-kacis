# Zıpzıp Macera v1.0.0 — sürüm notları

## Neler var
- **150 bölüm, 6 dünya**: ormandan Piksel Diyarı'na; her dünya kendi görünümünde.
- **Paralaks arka planlar**: bölümün arkasında dünyaya göre ilerleyen, gün saatine göre kayan manzara.
- **13 karakter**: altın, elmas ya da paketle açılır; seçmeden önce önizleme, haftalık %30 indirimli "günün teklifi".
- **Mağaza ve paketler**: elmas/altın paketleri, Başlangıç Paketi, Efsane Karakterler, Reklamsız.
- **Ödüllü reklam**: 2x altın, ücretsiz elmas, çark ve sandık anahtarı için isteğe bağlı reklam; günlük sınır var.
- **Devam Et**: düştüğün yerden reklam izleyerek ya da elmasla (10/20/40) devam, 2,5 sn dokunulmazlık.
- **Profil**: oyuncu adı, kod ve istatistikler.
- **Sıralama**: "En İleri" ve "Yıldız" listeleri; çevrimdışıyken son liste gösterilir.
- **Arkadaşlar**: kodla arkadaş ekleme, davet metnini paylaşma.
- **Hayalet yarışı**: arkadaşının (ya da kendi) en iyi koşusuna karşı yarış; canlı süre farkı, rakibi geçince ödül. Koşusu biten hayalet yavaşça solar.

## Paketler
| Dosya | İçerik |
|---|---|
| `ZipzipMacera-v1.0.0.apk` | Capacitor, tam oyun (150 bölüm) |
| `ZipzipMacera-demo-v1.0.0.apk` | Capacitor, demo (5 bölüm) |
| `ZipzipMacera-expo-v1.0.0.apk` | Expo, tam oyun — gerçek AdMob/Play Faturalandırma köprüsü |
| `ZipzipMacera-expo-demo-v1.0.0.apk` | Expo, demo |

Paket kimlikleri: `com.ziat.pikselkacis` (Capacitor), `com.ziat.pikselkacis.expo` (Expo). Kayıt anahtarı değişmedi; eski kayıtlar korunur.

## Mağaza güvenliği (v1.0.0 kuralı)
- **Satın alma yalnızca Expo kabuğunda gerçektir.** Kabuk yoksa (Capacitor APK, tarayıcı üretim derlemesi) paket düğmeleri "Uygulamada" yazar ve pasiftir; bedava ödül verilmez.
- Sahte satın alma yalnızca geliştirmede (`npm run dev`) ya da `VITE_SAHTE_MAGAZA=1` ile açılır.
- Ödüllü reklam: Expo'da AdMob; kabuk yokken 3 sn'lik oyun içi "TEST REKLAMI" kalır.

## Bilinen sınırlar
- Sunucu (profil, sıralama, arkadaş, hayalet) henüz VPS'te değil; oyun çevrimdışı çalışır, bu özellikler sunucu kurulunca (`server/KURULUM.md`) açılır.
- Reklamlar Google test kimlikleriyle çalışır; gerçek kimlikler `expo/ayarlar.js` içine girilecek.
- Satın alma, Google Play Console'da uygulama ve ürünler (SKU) oluşturulup bağlanınca gerçekleşir; sunucu tarafı doğrulama yok.
- Gerçek cihazda (Expo APK: tam ekran, reklam, titreşim) test bekliyor.
- APK'lar imzasız/debug anahtarıyla; mağazaya yükleme için yayın anahtarı gerekir.
