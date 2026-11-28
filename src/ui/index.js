import { Menu } from './Menu.js';
import { LevelSelect } from './LevelSelect.js';
import { Result } from './Result.js';
import { Quests } from './Quests.js';
import { Shop } from './Shop.js';
import { Daily } from './Daily.js';
import { Chest } from './Chest.js';
import { Achievements } from './Achievements.js';
import { Settings } from './Settings.js';
import { Toast } from './Toast.js';
import { Katman, katmanKur } from './Katman.js';
import { Devam } from './Devam.js';
import { AdPenceresi } from './AdPenceresi.js';
import { Profile } from './Profile.js';
import { Leaderboard } from './Leaderboard.js';
import { Teklif } from './Teklif.js';
import { Arkadaslar } from './Arkadaslar.js';
import { ArkadasEkle } from './ArkadasEkle.js';
import { Yaris } from './Yaris.js';
import '../meta/satin.js'; // bekleyen satın alma dinleyicisi
import { baslat } from '../meta/index.js';
import { SADE } from '../config.js';

baslat(); // bus dinleyicilerini en başta kur (oyun doğrudan başlasa da görevler/ödüller işlensin)

// Menu ilk sırada: A'nın sahneleri (Boot...) önce gelir, yoksa Menu açılır.
const TUM = [Menu, LevelSelect, Result, Quests, Shop, Daily, Chest, Achievements, Settings, Toast, Katman, Devam, AdPenceresi, Profile, Leaderboard, Teklif, Arkadaslar, ArkadasEkle, Yaris];
// Sade sürümde sunucu/reklam/gerçek para sahneleri hiç kaydedilmez
const SUNUCULU = new Set([Katman, AdPenceresi, Profile, Leaderboard, Teklif, Arkadaslar, ArkadasEkle, Yaris]);
export const metaScenes = SADE ? TUM.filter((s) => !SUNUCULU.has(s)) : TUM;
export { katmanKur };
