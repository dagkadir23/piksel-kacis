// Kısa titreşim: yalnızca yerel (Android) uygulamada ve ayar açıksa. Web'de sessizce geçer.
// İki yol: Capacitor Haptics (APK) ya da Expo WebView köprüsü (window.ReactNativeWebView).
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { getSetting } from '../meta/save.js';

export function buzz(strong = false) {
  try {
    if (!getSetting('haptics')) return;
    // Expo sürümü: titreşimi expo-haptics yapar, WebView mesajı iletir
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
      window.ReactNativeWebView.postMessage(JSON.stringify({ t: 'haptic', s: strong ? 'medium' : 'light' }));
      return;
    }
    if (!Capacitor.isNativePlatform()) return;
    Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
  } catch { /* sessiz */ }
}
