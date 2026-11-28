// vite build -> cap sync -> gradlew assembleDebug -> apk/ZipzipMacera-v<surum>.apk
import { execSync } from 'node:child_process';
import { writeFileSync, copyFileSync, mkdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const surum = JSON.parse(readFileSync('package.json', 'utf8')).version;
const env = { ...process.env, JAVA_HOME: 'C:/Program Files/Java/jdk-17', ANDROID_HOME: 'D:/Android/Sdk', ANDROID_SDK_ROOT: 'D:/Android/Sdk' };
if (!existsSync('android/local.properties')) writeFileSync('android/local.properties', 'sdk.dir=D:/Android/Sdk' + String.fromCharCode(10));
env.PATH = `${env.JAVA_HOME}/bin;${env.PATH}`;
const calistir = (c, cwd = '.') => execSync(c, { stdio: 'inherit', cwd, env });

// Bayraklar: --demo (ilk 5 bölüm), --sade (sunucusuz, reklamsız, gerçek parasız; VITE_SADE=1),
// --acik (sade + hepsi açık; VITE_HEPSI_ACIK=1; ayrı paket kimliği .acik ve ad "Zıpzıp Açık" → normal sürümün yanına kurulur)
const demo = process.argv.includes('--demo');
const acik = process.argv.includes('--acik');
const sade = acik || process.argv.includes('--sade');
if (sade) env.VITE_SADE = '1';
if (acik) env.VITE_HEPSI_ACIK = '1';
const stringsYol = join('android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
const stringsEski = readFileSync(stringsYol, 'utf8');
try {
  if (acik) writeFileSync(stringsYol, stringsEski.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">Zıpzıp Açık</string>').replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">Zıpzıp Açık</string>'));
  calistir(demo ? 'npx vite build --mode demo' : 'npx vite build');
  calistir('npx cap sync android');
  calistir(`"${resolve("android", "gradlew.bat")}" assembleDebug${acik ? ' -PhepsiAcik=1' : ''}`, "android");
} finally { writeFileSync(stringsYol, stringsEski); } // geçici ad değişikliği geri alınır
const kaynak = join('android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!existsSync(kaynak)) throw new Error('APK bulunamadı: ' + kaynak);
mkdirSync('apk', { recursive: true });
const hedef = join('apk', acik ? `ZipzipMacera-v${surum}-hepsi-acik.apk` : `ZipzipMacera-${demo ? 'demo-' : ''}${sade ? '' : 'sunuculu-'}v${surum}.apk`);
copyFileSync(kaynak, hedef);
console.log(`APK hazır: ${hedef} (${(statSync(hedef).size / 1048576).toFixed(1)} MB)`);
