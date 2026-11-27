// app.json'a ek olarak: AdMob uygulama kimliği ayarlar.js'ten gelir (config plugin derleme anında okur).
const ayarlar = require('./ayarlar');

module.exports = ({ config }) => {
  const k = ayarlar.testModu ? ayarlar.test : ayarlar.gercek;
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      // Gerçek kimlik boşsa test kimliğine düş: AdMob uygulama kimliği olmadan uygulama açılışta çöker
      ['react-native-google-mobile-ads', { androidAppId: k.androidAppId || ayarlar.test.androidAppId, iosAppId: 'ca-app-pub-3940256099942544~1458002511' }],
      'expo-iap',
    ],
  };
};
