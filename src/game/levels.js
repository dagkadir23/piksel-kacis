// Seviye yükleyici (sözleşme §5). src/levels boşsa test seviyesi (_test-level.json) bölüm 1 olur.
import testLevel from './_test-level.json';
import { MAX_LEVEL } from '../config.js';

const mods = import.meta.glob('../levels/*.json', { eager: true, import: 'default' });
const LEVELS = new Map();
for (const [path, lv] of Object.entries(mods)) {
  if (!lv || !Array.isArray(lv.grid)) continue;
  const id = Number(lv.id) || Number(path.match(/(\d+)\.json$/)?.[1]);
  if (id && id <= MAX_LEVEL) LEVELS.set(id, { ...lv, id });
}
export const usingTestLevel = LEVELS.size === 0;
if (usingTestLevel) LEVELS.set(1, { ...testLevel, id: 1 });

// id 0 = motor test seviyesi (geliştirme: ?bolum=test)
export const getLevel = (id) => (Number(id) === 0 ? { ...testLevel, id: 0 } : LEVELS.get(Number(id)) || null);
export const levelIds = () => [...LEVELS.keys()].sort((a, b) => a - b);
export const nextLevelId = (id) => levelIds().find((i) => i > id) ?? null;
export const testLevelData = testLevel;
