# Zıpzıp Macera

(Klasör/depo adı `piksel-kacis` kalır; paket kimlikleri `com.ziat.pikselkacis[.expo]`.)

Zıpzıp Macera — yatay mobil 2D platform oyunu, v1.0.1 (Phaser 3 + Vite; Capacitor 6 ve Expo kabukları). Görseller: Kenney Pixel Line Platformer (CC0).

- `npm run dev` — tarayıcıda çalıştır
- `npm run levels:check` — seviyelerin geçilebilirliğini doğrula
- `npm run apk` / `apk:demo` — Capacitor APK (`apk/ZipzipMacera-[demo-]v<surum>.apk`), JDK 17 gerekir
- `npm run apk:expo` / `apk:expo:demo` — Expo APK (`apk/ZipzipMacera-expo-[demo-]v<surum>.apk`; gerçek AdMob/Play köprüsü)
- Testler: `node src/meta/_test.mjs`, `node server/test.mjs`, `npm run levels:check`
- Satın alma yalnızca Expo kabuğunda gerçek; geliştirmede (`npm run dev`) ya da `VITE_SAHTE_MAGAZA=1` ile sahte. Ayrıntı: `docs/SURUM-NOTLARI.md`, `docs/YEREL-KOPRU.md`

Ajanlar arası kurallar: `docs/SOZLESME.md`.
