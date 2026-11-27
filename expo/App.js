// Piksel Kaçış - Expo sarmalayıcı: Phaser oyunu (tek dosya oyun.html) tam ekran WebView'de çalışır.
// Geliştirme: EXPO_PUBLIC_OYUN_URL=http://<LAN-IP>:5173 (ya da app.json extra.devUrl) ile Vite dev sunucusuna bağlanır.
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useKeepAwake } from 'expo-keep-awake';
import Constants from 'expo-constants';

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

  // Oyundan gelen mesajlar: titreşim köprüsü
  const mesaj = (e) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.t === 'haptic') {
        const stil = m.s === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy
          : m.s === 'medium' ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light;
        Haptics.impactAsync(stil).catch(() => {});
      }
    } catch { /* sessiz */ }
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
          onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})}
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
