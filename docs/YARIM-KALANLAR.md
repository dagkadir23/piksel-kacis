# İş takibi — Piksel Kaçış (kullanıcı istekleri, 2026-11-27/28)

Durum: ✅ bitti · 🔄 ajanda · ⏳ sırada · ⛔ yapılmayacak

| # | İstek | Durum | Kim / not |
|---|---|---|---|
| 1 | Bölümlerin arkasına dünyalara göre ilerleyen arka plan | ✅ | 8a323d9 — 6 dünya × 4 katman, gün saati kayar |
| 2 | Görüntü kalitesi | ✅ | 8a323d9 — kamera titremesi giderildi (cihaz pikseline hizalı takip) |
| 3 | Expo'ya taşı | ✅ | Expo kabuğu + APK derlendi (v1.0.0) |
| 4 | Ödüllü reklam teşvikleri (2x altın, ücretsiz elmas, çark, sandık anahtarı; geçiş reklamı kuralları) | ✅ | Oyun tarafı ✅ (günde 12); Expo'da AdMob (şimdilik Google test kimlikleri) |
| 5 | Paket satın alma (elmas/altın paketleri, başlangıç paketi, karakter paketi, reklamsız) | ✅ | Mağaza ✅; gerçek satın alma yalnızca Expo kabuğunda (kabuksuz üretimde pasif); Play Console bağlanınca canlı |
| 6 | Yeni karakterler (altın/elmas ya da paketle) | ✅ | 13 karakter (8 yeni), seçme/önizleme, haftalık %30 teklif |
| 7 | Bölümü olduğu yerden devam ettirme (reklam ya da elmas) | ✅ | reklam (deneme başına 1) ya da 10/20/40 elmas, 2,5 sn dokunulmazlık |
| 8 | Her kullanıcıya profil | ✅ | ekran + API (server/, KURULUM.md); VPS'e kurulum bekliyor |
| 9 | Sıralama (en ileri gidenler) | ✅ | En İleri / Yıldız; çevrimdışı önbellek |
| 10 | Arkadaş ekleme | ✅ | sunucu + oyun tarafı ✅ (test 63/63); VPS'e kurulum bekliyor |
| 11 | Hayalet yarışı (arkadaşla birlikte oynama, eşzamansız) | ✅ | sunucu + oyun tarafı ✅; bitince hayalet solar |
| 12 | Gerçek zamanlı ortak oyun | ⛔ | Kullanıcı kararı: boşver |
| 13 | Tüm testler | ✅ | build, meta testleri, levels:check, sunucu test.mjs, Playwright duman testi |
| 14 | APK'lar | ✅ | Capacitor tam + demo, Expo tam + demo → `apk/` |
| 15 | GitHub'a push | ✅ | ana oturum, her ajan raporundan sonra |
| 17 | Oyunun adı **Zıpzıp Macera** olacak, son hali **v1.0.0** | ✅ | en sonda: uygulama adı (Capacitor+Expo), menü/açılış başlığı, index.html title, README, APK adları `ZipzipMacera-v1.0.0*.apk`, versionCode/versionName. Paket kimlikleri (com.ziat.pikselkacis[.expo]) ve kayıt anahtarı DEĞİŞMEZ (eski kayıtlar ve kurulu demo bozulmasın). Klasör/repo adı aynı kalır. |
| 18 | v1.0.0'ı yayınla | ✅ | GitHub (özel depo) sürümü `v1.0.0` + APK'lar ekli. Play Store hesabı yok → mağazaya yükleme sonra. |
| 19 | Telefonda donma (menü ve bölüm geçişi) | ✅ | Kök neden sunucu değildi: (1) `Game.create` önceki bölümden kalan yok edilmiş arka planı kullanıp `null.setSize` hatasıyla sahne açılışını yarıda bırakıyordu (2. bölüm girişinde donma); (2) `Result._gidiyor` bayrağı sahne yeniden kullanılınca true kalıyor, 2. bölüm sonunda "Sonraki Bölüm" ölü kalıyordu (`temel()` artık sıfırlıyor); (3) geçiş reklamı cevabı gelmezse 6 sn sonra devam; (4) hayalet deposu her çağrıda JSON.parse ediliyordu → bellek önbelleği; (5) API: 4 sn zaman aşımı + geri çekilme, sade sürümde istemci tamamen kapalı. Ölçüm için `npm run donma` (scripts/donma-testi.mjs). Sade sürüm (VITE_SADE=1) ve hepsi açık (VITE_HEPSI_ACIK=1) eklendi; v1.0.1. Cihazda doğrulama bekliyor. |
| 16 | Bilgisayarı kapat | ✅ | en son, her şey push edildikten sonra |

## Sonraya kalanlar (kullanıcı onayı gerekir)
- Sunucuyu VPS'e kurma + `piksel.ziatstudio.com` DNS kaydı (`server/KURULUM.md`).
- Gerçek AdMob / Google Play Console kimlikleri, satın alma sunucu doğrulaması.
- Telefonda gerçek cihaz testi (Expo APK, immersive, reklam, titreşim).

## Teknik notlar (ajan raporlarından)
- Expo: SDK 58.1, oyun tek dosya `expo/assets/oyun/oyun.html` (derleme çıktısı, commit dışı). Gradle 9.4.1 indirmesi yavaş → hazır 9.7.1/9.5.0'a yönlendirme `apk-expo.mjs`'de.
- Sunucu: PHP 8 + SQLite; aynı cihazla /kayit yeni token verir; hata kodları ad-gecersiz, ad-alinmis, kufur, bolum-atlama, sure-kisa, cok-istek, yetkisiz, bulunamadi.
- Karakter fiyatları: tilki 1200, kedi 1500, kurbaga 1800 altın; robot 60, ninja 80, astronot 100 elmas; ejderha 400, sovalye 500 elmas (karakter_paketi ile de).
- Oyun ajanının planı: save.js SAVE_VERSION=3; meta/reklam.js (günde 12, elmas 3/gün), meta/devam.js (10/20/40), meta/satin.js (token tekrar ödül vermez); sahneler Katman, Devam, Profile, Leaderboard; Shop yeniden.
