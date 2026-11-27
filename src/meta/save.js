// Ajan B genişletecek; aşağıdaki imzalar sözleşmedir (docs/SOZLESME.md §4).
import { SAVE_KEY } from '../config.js';
const varsayilan = () => ({ coins: 0, gems: 0, levels: {}, skin: 'blue', settings: { sound: true, music: true, haptics: true } });
let cache = null;
export function getSave() {
  if (cache) return cache;
  try { cache = { ...varsayilan(), ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { cache = varsayilan(); }
  return cache;
}
export function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(getSave())); } catch {} }
export const getSkin = () => getSave().skin || 'blue';
export const getSetting = (k) => getSave().settings?.[k] !== false;
export const isLevelUnlocked = (id) => id === 1 || !!getSave().levels[id - 1]?.done;
