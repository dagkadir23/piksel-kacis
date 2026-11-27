// Oyun (src/game) ile meta sistemler (src/meta, src/ui) arasındaki TEK iletişim kanalı.
// Olay adları ve yükleri docs/SOZLESME.md §3'te tanımlı; değiştirmeden önce sözleşmeyi güncelle.
import Phaser from 'phaser';
export const bus = new Phaser.Events.EventEmitter();
