// Zıpzıp Macera - Expo sarmalayıcı: Phaser oyunu (tek dosya oyun.html) tam ekran WebView'de çalışır.
// Geliştirme: EXPO_PUBLIC_OYUN_URL=http://<LAN-IP>:5173 (ya da app.json extra.devUrl) ile Vite dev sunucusuna bağlanır.
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useKeepAwake } from 'expo-keep-awake';
import Constants from 'expo-constants';
import { koprukur } from './kopru';

SplashScreen.preventAutoHideAsync().catch(() => {});

const ARKA = '#FCDFCD';
// Geliştirme adresi: ortam değişkeni önce, sonra app.json extra.devUrl; boşsa gömülü oyun kullanılır
const DEV_URL = (process.env.EXPO_PUBLIC_OYUN_URL || Constants.expoConfig?.extra?.devUrl || '').trim();

// oyun.html'i documentDirectory altına kopyala: yol (origin) sabit kalır, localStorage kayıtları korunur.
// (Asset localUri cache klasörüne düşebilir ve temizlenebilir; documentDirectory temizlenmez.)
async function oyunYoluHazirla() {
  const asset = Asset.fromModule(require('./assets/oyun/oyun.html'));
  await asset.downloadAsync();
  const kaynak = asset.localUri || asset.uri;
  const klasor = FileSystem.documentDirectory + 'oyun/';
  const hedef = klasor + 'oyun.html';
  try {
    await FileSystem.makeDirectoryAsync(klasor, { intermediates: true });
    // Boyut ya da sürüm değişince yeniden kopyala (uygulama güncellemesinde yeni oyun gelsin)
    const eski = await FileSystem.getInfoAsync(hedef);
    const yeni = await FileSystem.getInfoAsync(kaynak);
    if (!eski.exists || eski.size !== yeni.size) {
      if (eski.exists) await FileSystem.deleteAsync(hedef, { idempotent: true });
      await FileSystem.copyAsync({ from: kaynak, to: hedef });
    }
    return hedef;
  } catch (e) {
    return kaynak; // kopyalama olmazsa doğrudan asset yolu
  }
}

export default function App() {
  useKeepAwake();
  const web = useRef(null);
  const [uri, setUri] = useState(DEV_URL || null);
  const [hata, setHata] = useState(null);

  // Gömülü oyun yolunu hazırla
  useEffect(() => {
    if (DEV_URL) return;
    oyunYoluHazirla().then(setUri).catch((e) => setHata(String(e)));
  }, []);

  // Tam ekran: durum çubuğu gizli, gezinme çubuğu immersive
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const uygula = () => {
      NavigationBar.setVisibilityAsync('hidden').catch(() => {});
      NavigationBar.setBehaviorAsync?.('overlay-swipe')?.catch?.(() => {});
    };
    uygula();
    const t = setInterval(uygula, 4000); // kullanıcı kenardan çekince çubuk geri gelirse tekrar gizle
    return () => clearInterval(t);
  }, []);

  // Android geri tuşu: oyuna olay gönder (pk:geri) + Escape tuşu (duraklat/devam)
  useEffect(() => {
    const abone = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(
        "window.dispatchEvent(new CustomEvent('pk:geri'));" +
        "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));true;"
      );
      return true;
    });
    return () => abone.remove();
  }, []);

  // Oyun -> kabuk köprüsü (kopru.js): reklam, mağaza, paylaşım, titreşim. Yanıtlar pk:yerel olayıyla döner.
  const yuklendi = useRef(false);
  const kuyruk = useRef([]);
  const gonderRaw = (d) => {
    const js = "window.dispatchEvent(new CustomEvent('pk:yerel',{detail:" +
      JSON.stringify(d).split(String.fromCharCode(8232)).join('\u2028').split(String.fromCharCode(8233)).join('\u2029') + "}));true;";
    web.current?.injectJavaScript(js);
  };
  const gonder = (d) => { if (yuklendi.current) gonderRaw(d); else kuyruk.current.push(d); };
  const kopru = useRef(null);
  if (!kopru.current) kopru.current = koprukur(gonder);
  const mesaj = (e) => kopru.current.mesaj(e.nativeEvent.data);
  const yuklendiOlayi = () => {
    SplashScreen.hideAsync().catch(() => {});
    yuklendi.current = true;
    // Oyun betikleri başlasın diye kısa gecikmeyle bekleyen yanıtları ilet, sonra açılış taraması
    setTimeout(() => { kuyruk.current.splice(0).forEach(gonderRaw); kopru.current.acilis(); }, 1200);
  };

  return (
    <View style={styles.kok}>
      <StatusBar hidden />
      {uri ? (
        <WebView
          ref={web}
          source={{ uri }}
          style={styles.web}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback
          setSupportMultipleWindows={false}
          overScrollMode="never"
          bounces={false}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          androidLayerType="hardware"
          setBuiltInZoomControls={false}
          onMessage={mesaj}
          onLoadEnd={yuklendiOlayi}
          onError={(e) => setHata(e.nativeEvent.description)}
        />
      ) : null}
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1, backgroundColor: ARKA },
  web: { flex: 1, backgroundColor: ARKA },
  hata: { position: 'absolute', top: 8, left: 8, right: 8, color: '#8a1c1c', fontSize: 12 },
});
