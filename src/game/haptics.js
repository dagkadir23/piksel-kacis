// Kısa titreşim: yalnızca yerel (Android) uygulamada ve ayar açıksa. Web'de sessizce geçer.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { getSetting } from '../meta/save.js';

export function buzz(strong = false) {
  try {
    if (!Capacitor.isNativePlatform() || !getSetting('haptics')) return;
    Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
  } catch { /* sessiz */ }
}
