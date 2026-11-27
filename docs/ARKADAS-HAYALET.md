# Arkadaş sistemi ve hayalet yarışı (sözleşme)

Karar (kullanıcı, 2026-11-27): arkadaş ekleme + hayalet yarışı yapılacak. Gerçek zamanlı ortak oyun YAPILMAYACAK.
Temel sözleşme: docs/YEREL-KOPRU.md (kimlik, taban adres, hata biçimi aynı).

## 1. Arkadaşlar

- Her oyuncunun değişmeyen 6 karakterlik **arkadaş kodu** var (`A-Z2-9`, karışan harfler yok: 0/O, 1/I). Kayıtta üretilir, profilde gösterilir, "Paylaş" ile gönderilir.
- Ekleme kodla ya da tam takma adla yapılır → istek → karşı taraf kabul eder. En fazla 100 arkadaş, 50 bekleyen istek.

| Uç | Gövde → Yanıt |
|---|---|
| `POST /arkadas/ekle` | `{kod}` veya `{ad}` → `{durum:'gonderildi'\|'zaten-arkadas'\|'karsilikli-kabul'}` (karşı taraf da istek gönderdiyse doğrudan arkadaş olunur) |
| `POST /arkadas/yanit` | `{oyuncuId, kabul:true\|false}` → `{ok}` |
| `POST /arkadas/sil` | `{oyuncuId}` → `{ok}` |
| `GET /arkadas` | → `{arkadaslar:[{oyuncuId, ad, karakter, enIleriBolum, yildiz, sonGorulme}], gelen:[...], giden:[...], olaylar:[{tur:'rekor-kirildi', oyuncuId, ad, bolum, sureMs, zaman}]}` |
| `GET /siralama?...&kapsam=arkadas` | Arkadaşlar + ben arasında sıralama (biçim aynı) |

Olaylar: bir arkadaş, benim hayalet süremi geçtiğinde `rekor-kirildi` olayı oluşur (son 30 gün, en fazla 50).

Köprü eki: `{t:'paylas', id, metin}` → kabuk sistem paylaşım penceresini açar (Expo `Share`). Kabuk yoksa `navigator.share`, o da yoksa panoya kopyala + bildirim.

## 2. Hayalet yarışı

- Kayıt: bölüm boyunca oyuncunun `x, y` (tam sayı dünya pikseli), animasyon karesi ve yönü **her 2 fizik adımında** (~30 Hz) örneklenir. Biçim: başlık + farkla (delta) kodlanmış Int8/Int16 dizisi → base64. 3 dakikalık koşu ≤ 32 KB olmalı.
- **Bağlayıcı başlık (sunucu doğrular):** base64 çözülen verinin ilk 2 baytı örnek sayısı (uint16, küçük-endian). `sureMs ≈ örnek × 33,3 ms` (±%10), aksi 400 `sure-tutarsiz`. Çözülmüş ≤ 64 KB.
- Hayalet yüklemeden ÖNCE bölüm `/bolum` ile bildirilmiş olmalı (yoksa 400 `bolum-tamamlanmadi`); `sureMs`, bildirilen en iyiden 50 ms'den fazla hızlı olamaz.
- Hata kodları: 403 `yasak` (arkadaş olmayanın hayaleti), 409 `arkadas-siniri` / `istek-siniri`, 400 `kendi-kodun`. `kapsam=arkadas` token ister.
- Yalnızca bölüm **tamamlanınca** ve süre oyuncunun o bölümdeki en iyisiyse saklanır: yerelde (kendi hayaletin, çevrimdışı çalışır) ve sunucuda.
- "Devam Et" (canlanma) kullanılmış koşu da geçerlidir; süre toplam süredir.

| Uç | Gövde → Yanıt |
|---|---|
| `POST /hayalet` | `{bolum, sureMs, veri}` → `{kaydedildi:true\|false}` (daha iyi değilse false). En fazla 64 KB; `sureMs`, örnek sayısıyla tutarlı olmalı (±%10); bolum, oyuncunun tamamladığı bir bölüm olmalı |
| `GET /hayalet/{oyuncuId}/{bolum}` | → `{oyuncuId, ad, karakter, sureMs, veri}` (yalnızca kendin veya arkadaşın) |
| `GET /hayalet/arkadaslar/{bolum}` | → `{liste:[{oyuncuId, ad, karakter, sureMs}]}` süreye göre artan |

Oyunda:
- Bölüm başlatmadan önce (bölüm seçimi) "Yarış" seçeneği: kendi rekorun ya da hayaleti olan arkadaşlar (süreleriyle). Seçilmezse normal oyun.
- Hayalet yarı saydam (%45), seçtiği karakterle, üstünde küçük ad etiketi; çarpışmaz, nesne toplamaz. HUD'da canlı fark ("+1.8 sn" / "−0.6 sn").
- Bitişte: "X'i 2.3 sn farkla geçtin" ya da "X'e 1.1 sn yetişemedin — tekrar dene". Bir arkadaşı o bölümde ilk kez geçince küçük ödül (ör. 25 altın, bölüm başına bir kez). Ödüllü reklam ile "Rövanş ödülünü 2 katına çıkar" fırsatı.
- Ana menüde arkadaş olayları için küçük bildirim noktası ("Ayşe 12. bölümde rekorunu kırdı → Rövanş").
