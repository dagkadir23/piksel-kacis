# Seviye üretici (6–150)

Demo 1–5 elle yapıldı. 6–150 `scripts/seviye-uret.mjs` ile üretilir (kalıplar: `scripts/uretec/kaliplar.mjs`, adlar/ipuçları: `scripts/uretec/ad-ipucu.mjs`).

```
node scripts/seviye-uret.mjs 6 150            # hepsini yeniden üret (src/levels/level-006..150.json)
node scripts/seviye-uret.mjs 40 45 --seed 7   # aralık + farklı tohum
node scripts/seviye-uret.mjs 6 150 --kuru     # yazmadan doğrula
npm run levels:check                          # doğrulayıcı (150 seviye)
python scripts/seviye-onizle.py               # önizleme PNG (sadece örnekleri depoya ekle)
```

Aynı tohum + aynı `AYAR` = aynı seviyeler. Ayarlar `seviye-uret.mjs` başındaki tek `AYAR` nesnesinde: zorluk çarpanları (`zorluk`), boşluk sınırları (`bosluk`), düşman yoğunluğu (`dusman.yogunluk`), uzunluklar (`uzunluk`), altın aralığı, kontrol noktası sayısı, süre payları (`sure`), kovalayan hızı (`chase`).

## Üretim akışı
Başlangıç (12 karo düz, P) → kalıp dizisi → bitiş (E). Kalıplar ağırlıklı rastgele seçilir (dünya teması × zorluk, `min` bölüm kapısı, zemin yüksekliği uygunluğu). Araya zorunlu olarak: 1–3 kontrol noktası (uzunluğa göre), 3 elmas kalıbı (%20 kolay, %50 becerili, %80 gizli), her 5–7 kalıpta dinlenme. Sonra: düşman serpiştirme, altın dengeleme (44–88), süs, tabela, ipucu.
Doğrulama: `dogrula()` hatasızsa + ek kontroller (aynı kalıp art arda 3 kez yok — zaten arka arkaya aynı kalıp seçilmez; altın 44–88; K 1–3; genişlik; aynı grid / çok benzer kalıp dizisi yok; ad tekrarı yok). Başarısızsa aynı bölüm için deneme numarası değişir (en çok 50), olmazsa hata verilir.

## Kalıp kütüphanesi (30)
Arazi: `duzluk`, `basamakYukari`, `basamakAsagi`, `cukur`, `cukurCift`, `adalar`, `merdiven` (`=` platformlar, farklı yükseklik), `yuzenAdalar` (`=` zinciri).
Düşman: `tirtilDuzlugu`, `tirtilTepe`, `tirtilCukur`, `ariKoridoru`, `ariCukur`, `sinekKoridoru`, `sinekCukuru`.
Tehlike/kutu: `dikenTarlasi`, `kutuDuvari`, `kutuPiramit`, `kutuSirasi`.
Mekanizma: `moverYatay`, `moverDikey` (+3 yukarı), `butonKapi` (süre = koşu mesafesi × 1.4 + engel payı; kapı 6 karo), `fallerZinciri`, `yayKulesi` (yaysız çıkılamaz 6 karo duvar).
Özel: `dinlenme` (altın şekilleri, kalp), `kontrol` (K), elmas: `elmasKolay`, `elmasBecerili` (yüksek `=` platform), `elmasGizliYay` (yayla ulaşılan yüksek platform), `elmasGizliCukur` (5 karo çukurda sütun üstünde, risk-ödül).

## Dünyalar ve zorluk eğrisi
| Dünya | Bölüm | Tema (ağırlıklı kalıplar) | Uzunluk (karo) | Zorluk d (0–1) |
|---|---|---|---|---|
| 1 Yeşil Ovalar | 1–25 | tırtıl, basamak, çukur, adalar | 144–191 | 0.05–0.51 |
| 2 Arı Vadisi | 26–50 | arı, mover, `=` zincirleri | 154–222 | 0.12–0.64 |
| 3 Kutu Kanyonu | 51–75 | kutu, sinek, silah | 166–248 | 0.18–0.76 |
| 4 Mekanik Kale | 76–100 | buton-kapı, mover, ek zamanlı bölüm | 192–262 | 0.24–0.89 |
| 5 Dikenli Zirveler | 101–125 | faller, yay, diken | 192–272 | 0.31–1.00 |
| 6 Piksel Diyarı | 126–150 | hepsinin karışımı | 225–280 | 0.37–1.00 |

- Zorluk `d` = 0.7 × genel ilerleme + 0.3 × dünya-içi sıra (dünya başında düşer: testere dişi). Her `id%5==3` bölüm rahat (×0.6), kovalamaca ×0.85, final ×1.2.
- Her `id%5==0` bölüm `chase` (25'in katları hariç: finaller normal ve uzun). Zamanlı (`timed`): her dünyada `id%5==2` (dünya 4'te ayrıca `id%5==4`); `timeLimit` = tahmin × 1.6.
- `d` boşluk genişliğini (3→5), düşman/diken sayısını, kalıp parametrelerini artırır. Kalıplara `min` bölüm kapısı: tırtıl/arı/basamak 6, mover 8, kutu 7–10, diken 10, sinek 9–11, buton 14, faller 26, yay 30.
- Tüm 6+ bölümlerde `player.doubleJump:true`, `player.blaster:true`.
