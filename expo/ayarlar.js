// Zıpzıp Macera - Expo kabuğu ayarları (TEK YER).
// Gerçek yayına çıkarken yalnızca bu dosyadaki değerleri doldurun:
//  1) AdMob konsolunda (admob.google.com) uygulamayı ekleyin; "Uygulama kimliği" (ca-app-pub-XXXX~YYYY)
//     -> androidAppId. Reklam birimlerini oluşturun (Ödüllü, Geçiş): kimlikleri (ca-app-pub-XXXX/ZZZZ)
//     -> odulluBirim / gecisBirim. testModu'nu false yapın.
//  2) Google Play Console'da uygulama + uygulama içi ürünleri aynı SKU adlarıyla oluşturun
//     (aşağıdaki urunler listesi; tüketilebilir/kalıcı ayrımı aynı olmalı).
//  3) Bu dosya hem uygulama (App.js) hem app.config.js (derleme) tarafından okunur; değiştirince APK'yı yeniden derleyin.
module.exports = {
  // true: Google'ın herkese açık TEST kimlikleri kullanılır (gerçek para/ihlal riski yok)
  testModu: true,
  // Google'ın resmi test kimlikleri
  test: {
    androidAppId: 'ca-app-pub-3940256099942544~3347511713',
    odulluBirim: 'ca-app-pub-3940256099942544/5224354917',
    gecisBirim: 'ca-app-pub-3940256099942544/1033173712',
  },
  // Gerçek kimlikler (testModu=false iken kullanılır) - BOŞ: doldurulacak
  gercek: {
    androidAppId: '',
    odulluBirim: '',
    gecisBirim: '',
  },
  // Uygulama içi ürünler (Google Play SKU). tuketilebilir=true: satın alınır alınmaz tüketilir (tekrar alınabilir)
  urunler: {
    elmas_80: { tuketilebilir: true },
    elmas_250: { tuketilebilir: true },
    elmas_700: { tuketilebilir: true },
    altin_5000: { tuketilebilir: true },
    baslangic_paketi: { tuketilebilir: false },
    karakter_paketi: { tuketilebilir: false },
    reklamsiz: { tuketilebilir: false },
  },
};
