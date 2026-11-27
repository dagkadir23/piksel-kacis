// Expo sürümü APK: vite build -> tek-dosya -> expo prebuild -> gradlew assembleRelease -> apk/PikselKacis-expo[-demo]-v<surum>.apk
// Kullanım: npm run apk:expo  |  npm run apk:expo:demo
import { execSync } from 'node:child_process';
import { writeFileSync, copyFileSync, mkdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const surum = JSON.parse(readFileSync('package.json', 'utf8')).version;
const expoSurum = JSON.parse(readFileSync('expo/app.json', 'utf8')).expo.version;
// Aynı araçlar scripts/apk.mjs ile; önbellekler D'de kalsın (C dolu)
const env = {
  ...process.env,
  JAVA_HOME: 'C:/Program Files/Java/jdk-17',
  ANDROID_HOME: 'D:/Android/Sdk',
  ANDROID_SDK_ROOT: 'D:/Android/Sdk',
  npm_config_cache: process.env.npm_config_cache || 'D:/npm-cache',
  CI: '1',
};
env.PATH = `${env.JAVA_HOME}/bin;${env.PATH}`;
const calistir = (c, cwd = '.') => execSync(c, { stdio: 'inherit', cwd, env });

const demo = process.argv.includes('--demo');
calistir(demo ? 'npx vite build --mode demo' : 'npx vite build');
calistir('node scripts/tek-dosya.mjs');

if (!existsSync('expo/node_modules')) calistir('npm install', 'expo');
// android/ klasörü yoksa üret; varsa yalnızca app.json/yerel ayar değişikliklerini yansıt
calistir('npx expo prebuild -p android' + (existsSync('expo/android') ? '' : ' --no-install'), 'expo');
const sdk = 'sdk.dir=D:/Android/Sdk' + String.fromCharCode(10);
writeFileSync('expo/android/local.properties', sdk);

calistir(`"${resolve('expo', 'android', 'gradlew.bat')}" assembleRelease`, 'expo/android');
const kaynak = join('expo', 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!existsSync(kaynak)) throw new Error('APK bulunamadı: ' + kaynak);
mkdirSync('apk', { recursive: true });
const hedef = join('apk', `PikselKacis-expo-${demo ? 'demo-' : ''}v${expoSurum}.apk`);
copyFileSync(kaynak, hedef);
console.log(`APK hazır: ${hedef} (${(statSync(hedef).size / 1048576).toFixed(1)} MB) [oyun sürümü ${surum}]`);
