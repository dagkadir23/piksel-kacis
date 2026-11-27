// vite build -> cap sync -> gradlew assembleDebug -> apk/ZipzipMacera-v<surum>.apk
import { execSync } from 'node:child_process';
import { writeFileSync, copyFileSync, mkdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const surum = JSON.parse(readFileSync('package.json', 'utf8')).version;
const env = { ...process.env, JAVA_HOME: 'C:/Program Files/Java/jdk-17', ANDROID_HOME: 'D:/Android/Sdk', ANDROID_SDK_ROOT: 'D:/Android/Sdk' };
if (!existsSync('android/local.properties')) writeFileSync('android/local.properties', 'sdk.dir=D:/Android/Sdk' + String.fromCharCode(10));
env.PATH = `${env.JAVA_HOME}/bin;${env.PATH}`;
const calistir = (c, cwd = '.') => execSync(c, { stdio: 'inherit', cwd, env });

const demo = process.argv.includes('--demo');
calistir(demo ? 'npx vite build --mode demo' : 'npx vite build');
calistir('npx cap sync android');
calistir(`"${resolve("android", "gradlew.bat")}" assembleDebug`, "android");
const kaynak = join('android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!existsSync(kaynak)) throw new Error('APK bulunamadı: ' + kaynak);
mkdirSync('apk', { recursive: true });
const hedef = join('apk', `ZipzipMacera-${demo ? 'demo-' : ''}v${surum}.apk`);
copyFileSync(kaynak, hedef);
console.log(`APK hazır: ${hedef} (${(statSync(hedef).size / 1048576).toFixed(1)} MB)`);
