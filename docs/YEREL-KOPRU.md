# Yerel köprü ve sunucu sözleşmesi (para kazanma, profil, sıralama)

Kararlar (kullanıcı, 2026-11-27): mağazaya **Expo** sürümü çıkar; profil ve sıralama **kendi VPS'imizde**; şimdilik **Google test reklam kimlikleri ve sahte mağaza**, gerçek kimlikler tek ayar dosyasından girilir.

Karakterler yalnızca görünüştür (sıralama adil kalsın diye avantaj vermez).

## 1. Oyun ↔ Expo kabuğu (WebView postMessage)

Oyun tarafı: `src/platform/yerel.js` (tek giriş noktası). Expo tarafı: `expo/` içinde köprü işleyicisi.

Oyun → kabuk: `window.ReactNativeWebView.postMessage(JSON.stringify(msg))`

| msg | Anlamı |
|---|---|
| `{t:'reklam', id, tur:'odullu'}` | Ödüllü reklam göster |
| `{t:'reklam', id, tur:'gecis'}` | Geçiş (interstitial) reklamı göster |
| `{t:'urunler', id, skular:[...]}` | Mağaza ürünlerini ve yerel fiyatları getir |
| `{t:'satinal', id, sku}` | Satın alma başlat |
| `{t:'geriYukle', id}` | Kalıcı satın almaları geri yükle |
| `{t:'haptic', s:'light'\|'medium'\|'heavy'}` | Titreşim (yanıt yok) |
| `{t:'paylas', id, metin}` | Sistem paylaşım penceresi (Expo `Share`); yanıt `{ok}` |

Kabuk → oyun: `window.dispatchEvent(new CustomEvent('pk:yerel', {detail}))`

| detail | Anlamı |
|---|---|
| `{id, ok:true, sonuc}` / `{id, ok:false, hata}` | Yukarıdaki isteklerin yanıtı. `hata`: `'iptal'`, `'yok'` (reklam yüklenemedi), `'ag'`, `'bilinmiyor'` |
| reklam `sonuc`: `{odul:true\|false}` | Ödüllü reklam sonuna kadar izlendi mi |
| urunler `sonuc`: `[{sku, fiyat:'₺29,99', baslik}]` | |
| satinal `sonuc`: `{sku, token}` | Tüketilebilir ürünleri kabuk, oyun ödülü verdikten sonra değil, hemen tüketir (consume) |
| geriYukle `sonuc`: `{skular:[...]}` | Sahip olunan kalıcı ürünler |
| `{t:'bekleyenSatinAlma', sku, token}` (id'siz) | Uygulama açılışında yarım kalmış satın alma |

Kabuk yoksa (tarayıcı, Capacitor): `yerel.js` **sahte** davranır: ödüllü reklam = 3 sn'lik oyun içi "TEST REKLAMI" katmanı, satın alma = oyun içi onay penceresi (tarayıcı `confirm()` YOK). Böylece her şey tarayıcıda uçtan uca denenir.

### Ürün kimlikleri (Google Play SKU)

| SKU | Tür | İçerik |
|---|---|---|
| `elmas_80` | tüketilebilir | 80 elmas |
| `elmas_250` | tüketilebilir | 250 elmas (+%10) |
| `elmas_700` | tüketilebilir | 700 elmas (+%25) |
| `altin_5000` | tüketilebilir | 5000 altın |
| `baslangic_paketi` | kalıcı, tek sefer | 150 elmas + 3000 altın + 1 nadir karakter |
| `karakter_paketi` | kalıcı | tüm "efsane" karakterler |
| `reklamsiz` | kalıcı | geçiş reklamları kapanır; ödüllü reklam teklifleri reklamsız ödül verir (günlük sınır içinde) |

Test reklam kimlikleri (Google): uygulama `ca-app-pub-3940256099942544~3347511713`, ödüllü `ca-app-pub-3940256099942544/5224354917`, geçiş `ca-app-pub-3940256099942544/1033173712`.

## 2. Sunucu API (VPS, PHP + SQLite)

Kod: `server/`. Taban adres oyunda `VITE_API_URL` (varsayılan `https://piksel.ziatstudio.com/api`, alan adı daha kesin değil). Tüm gövdeler JSON. Kimlik: `Authorization: Bearer <token>`.

| Uç | Gövde → Yanıt |
|---|---|
| `POST /kayit` | `{cihazId, ad, karakter}` → `{oyuncuId, token, ad}` (aynı cihazId tekrar gelirse aynı hesap döner) |
| `POST /profil` (Bearer) | `{ad?, karakter?}` → `{profil}` |
| `GET /profil/{oyuncuId}` | → `{profil}` (herkese açık: ad, karakter, enIleriBolum, yildiz, sira) |
| `POST /bolum` (Bearer) | `{bolum, yildiz, sureMs}` → `{enIleriBolum, yildiz, sira}` |
| `GET /siralama?tur=ilerleme\|yildiz&limit=50` (Bearer isteğe bağlı) | → `{liste:[{sira, oyuncuId, ad, karakter, enIleriBolum, yildiz}], ben:{...}\|null}` |

- Ad: 3–16 karakter, harf (Türkçe dahil) / rakam / `_`, büyük-küçük harf duyarsız benzersiz, basit küfür süzgeci. Hata: `{hata:'ad-gecersiz'|'ad-alinmis'|'kufur'}` ve 400/409.
- Hile önlemi: `bolum` en fazla `enIleriBolum + 1` olabilir, 1..150; `sureMs` bölüm başına makul alt sınırın altındaysa reddedilir (≥ 8000 ms); `yildiz` 0–3, bölüm başına en iyisi tutulur; oyuncu başına dakikada en fazla 30 istek.
- Sıralama `ilerleme`: enIleriBolum ↓, yildiz ↓, ulaşma zamanı ↑. `yildiz`: yildiz ↓, enIleriBolum ↓.
- Satın alma doğrulaması (Google Play Developer API) ilk sürümde YOK; gerçek mağazaya çıkmadan önce `POST /satinalma/dogrula` eklenecek.

Oyun çevrimdışıyken `bolum` raporları kuyruğa alınır ve bağlantı gelince sırayla gönderilir; sıralama ekranı son alınan listeyi önbellekten gösterir.
