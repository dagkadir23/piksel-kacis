// Meta katmanı girişi: oyun olaylarını (bus) mantık modüllerine bağlar. Bir kez çağrılır.
import { bus } from '../bus.js';
import { ev } from './ortak.js';
import { onStat, onStart, onComplete, onFail } from './akis.js';
import { yenile } from './gorevler.js';

let kuruldu = false;
export function baslat() {
  if (kuruldu) return;
  kuruldu = true;
  yenile();
  bus.on('stat', onStat);
  bus.on('level:start', onStart);
  bus.on('level:complete', onComplete);
  bus.on('level:fail', onFail);
  ev.on('toast', (t) => bus.emit('toast', t));
  ev.on('save', () => bus.emit('save:changed', {}));
}
