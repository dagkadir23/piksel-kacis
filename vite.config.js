import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
const surum = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
export default defineConfig({
  base: './',
  define: { __SURUM__: JSON.stringify(surum) },
  optimizeDeps: { entries: ['index.html'] },
  // Expo/Gradle derlemesi sırasında dev sunucusu bu klasörleri izleyip çöküyordu
  server: { watch: { ignored: ['**/apk/**', '**/expo/**', '**/android/**'] } },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
