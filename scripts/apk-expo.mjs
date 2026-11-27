// Expo sürümü APK: vite build -> tek-dosya -> expo prebuild -> gradlew assembleRelease -> apk/ZipzipMacera-expo[-demo]-v<surum>.apk
// Kullanım: npm run apk:expo  |  npm run apk:expo:demo
import { execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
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
// Gradle dağıtımı: wrapper'ın istediği sürüm indirilmemişse (ağ yavaş) ~/.gradle'da hazır olan en yakın (en düşük, Kotlin uyumu için) 9.x sürümü kullan
function gradleSurumuDuzelt() {
  const dosya = 'expo/android/gradle/wrapper/gradle-wrapper.properties';
  let m = readFileSync(dosya, 'utf8');
  const ist = /gradle-([\d.]+)-(bin|all)\.zip/.exec(m);
  const kok = join(homedir(), '.gradle', 'wrapper', 'dists');
  const hazir = (ad) => existsSync(join(kok, ad)) && readdirSync(join(kok, ad)).some((h) => existsSync(join(kok, ad, h)) && readdirSync(join(kok, ad, h)).some((f) => f.endsWith('.ok')));
  if (!ist || hazir(`gradle-${ist[1]}-${ist[2]}`)) return;
  const ana = ist[1].split('.')[0];
  const adaylar = existsSync(kok) ? readdirSync(kok).filter((a) => /^gradle-[\d.]+-bin$/.test(a) && a.split('-')[1].split('.')[0] === ana && hazir(a)) : [];
  adaylar.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!adaylar.length) return;
  const secilen = adaylar[0].replace(/^gradle-/, '').replace(/-bin$/, '');
  m = m.replace(/gradle-[\d.]+-(bin|all)\.zip/, `gradle-${secilen}-bin.zip`);
  writeFileSync(dosya, m);
  console.log(`gradle ${ist[1]} indirilmemiş; hazır olan ${secilen} kullanılıyor`);
}
gradleSurumuDuzelt();
// Derleme süresi: yalnızca gerçek telefon ABI'leri (x86 emülatör için --tum-abi verin)
if (!process.argv.includes('--tum-abi')) {
  const gp = 'expo/android/gradle.properties';
  writeFileSync(gp, readFileSync(gp, 'utf8').replace(/^reactNativeArchitectures=.*$/m, 'reactNativeArchitectures=arm64-v8a,armeabi-v7a'));
}
const sdk = 'sdk.dir=D:/Android/Sdk' + String.fromCharCode(10);
writeFileSync('expo/android/local.properties', sdk);

calistir(`"${resolve('expo', 'android', 'gradlew.bat')}" assembleRelease`, 'expo/android');
const kaynak = join('expo', 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!existsSync(kaynak)) throw new Error('APK bulunamadı: ' + kaynak);
mkdirSync('apk', { recursive: true });
const hedef = join('apk', `ZipzipMacera-expo-${demo ? 'demo-' : ''}v${expoSurum}.apk`);
copyFileSync(kaynak, hedef);
console.log(`APK hazır: ${hedef} (${(statSync(hedef).size / 1048576).toFixed(1)} MB) [oyun sürümü ${surum}]`);
